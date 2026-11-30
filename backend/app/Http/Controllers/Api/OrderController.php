<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\IndexOrdersRequest;
use App\Http\Requests\Api\PayOrderRequest;
use App\Http\Requests\Api\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Transaction;
use App\Models\Wallet;
use App\Support\Audit;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function index(IndexOrdersRequest $request): JsonResponse
    {
        $perPage = max(1, min(50, $request->integer('per_page', 50)));
        $userId = auth()->id();

        $orders = Order::query()
            ->with(['listing', 'seller'])
            ->where(fn ($query) => $query->where('buyer_id', $userId)->orWhere('seller_id', $userId))
            ->latest()
            ->limit($perPage)
            ->get();

        return response()->json(['data' => OrderResource::collection($orders)]);
    }

    public function show(Order $order): JsonResponse
    {
        Gate::authorize('view', $order);
        $order->load(['listing', 'seller']);

        return response()->json(['data' => new OrderResource($order)]);
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $key = $request->string('idempotency_key')->toString();
        $listingPublicId = $request->string('listing_public_id')->toString();
        $listingId = (int) Listing::query()->where('public_id', $listingPublicId)->value('id');
        $quantity = (int) $request->integer('quantity');

        try {
            $result = DB::transaction(function () use ($key, $listingId, $quantity): array {
                $existing = Order::where('idempotency_key', $key)->lockForUpdate()->first();

                if ($existing) {
                    if (
                        $existing->buyer_id !== auth()->id()
                        || $existing->listing_id !== $listingId
                        || $existing->quantity !== $quantity
                    ) {
                        abort(422, 'That idempotency key is already in use.');
                    }

                    return ['order' => $existing, 'replayed' => true];
                }

                $listing = Listing::lockForUpdate()->findOrFail($listingId);

                if ($listing->status !== 'active') {
                    abort(422, 'That listing cannot be ordered right now.');
                }

                if ($listing->quantity < $quantity) {
                    abort(422, 'There is not enough stock for that quantity.');
                }

                if ($listing->user_id === auth()->id()) {
                    abort(422, 'You cannot buy your own listing.');
                }

                return [
                    'order' => Order::create([
                        'listing_id' => $listing->id,
                        'buyer_id' => auth()->id(),
                        'seller_id' => $listing->user_id,
                        'quantity' => $quantity,
                        'amount_xaf' => $listing->price_xaf * $quantity,
                        'status' => 'pending',
                        'idempotency_key' => $key,
                    ]),
                    'replayed' => false,
                ];
            });
        } catch (QueryException $exception) {
            if ($exception->getCode() !== '23000') {
                throw $exception;
            }

            $existing = Order::where('idempotency_key', $key)->first();

            if (! $existing) {
                throw $exception;
            }

            if (
                $existing->buyer_id !== auth()->id()
                || $existing->listing_id !== $listingId
                || $existing->quantity !== $quantity
            ) {
                abort(422, 'That idempotency key is already in use.');
            }

            $result = ['order' => $existing, 'replayed' => true];
        }

        $order = $result['order'];
        $order->load(['listing', 'seller']);

        if (! $result['replayed']) {
            Audit::log('order.created', 'Order', $order->id, ['listing_id' => $listingId]);
        }

        return response()->json([
            'data' => new OrderResource($order),
            'replayed' => $result['replayed'],
        ], $result['replayed'] ? 200 : 201);
    }

    public function pay(PayOrderRequest $request, Order $order): JsonResponse
    {
        $key = $request->string('idempotency_key')->toString();
        $reference = 'payment:'.$key;
        $saleReference = 'sale:'.$key;

        abort_unless(auth()->id() === $order->buyer_id, 403, 'Only the buyer can pay for this order.');

        $existing = Transaction::where('reference', $reference)->first();

        if ($existing) {
            if ($existing->order_id !== $order->id || $existing->user_id !== auth()->id()) {
                abort(422, 'That idempotency key is already in use.');
            }

            $order->refresh()->load(['listing', 'seller']);

            return response()->json([
                'data' => new OrderResource($order),
                'replayed' => true,
            ]);
        }

        $replayed = false;

        DB::transaction(function () use ($order, $reference, $saleReference, &$replayed): void {
            $locked = Order::lockForUpdate()->findOrFail($order->id);
            abort_unless(auth()->id() === $locked->buyer_id, 403, 'Only the buyer can pay for this order.');

            $duplicate = Transaction::where('reference', $reference)->lockForUpdate()->first();

            if ($duplicate) {
                if ($duplicate->order_id !== $locked->id || $duplicate->user_id !== $locked->buyer_id) {
                    abort(422, 'That idempotency key is already in use.');
                }

                $replayed = true;

                return;
            }

            Gate::authorize('pay', $locked);

            $listing = Listing::lockForUpdate()->findOrFail($locked->listing_id);

            if ($listing->quantity < $locked->quantity) {
                abort(422, 'There is not enough stock to complete this payment.');
            }

            $buyerWallet = Wallet::where('user_id', $locked->buyer_id)->lockForUpdate()->firstOrFail();
            $sellerWallet = Wallet::where('user_id', $locked->seller_id)->lockForUpdate()->firstOrFail();

            if ($buyerWallet->balance_xaf < $locked->amount_xaf) {
                abort(422, 'Your wallet balance is too low for this order.');
            }

            $buyerBalance = $buyerWallet->balance_xaf - $locked->amount_xaf;
            $sellerBalance = $sellerWallet->balance_xaf + $locked->amount_xaf;

            $buyerWallet->update(['balance_xaf' => $buyerBalance]);
            $sellerWallet->update(['balance_xaf' => $sellerBalance]);

            Transaction::create([
                'user_id' => $buyerWallet->user_id,
                'order_id' => $locked->id,
                'type' => 'payment',
                'amount_xaf' => -$locked->amount_xaf,
                'balance_after_xaf' => $buyerBalance,
                'reference' => $reference,
            ]);

            Transaction::create([
                'user_id' => $sellerWallet->user_id,
                'order_id' => $locked->id,
                'type' => 'sale',
                'amount_xaf' => $locked->amount_xaf,
                'balance_after_xaf' => $sellerBalance,
                'reference' => $saleReference,
            ]);

            $remaining = $listing->quantity - $locked->quantity;
            $listing->update([
                'quantity' => $remaining,
                'quantity_sold' => $listing->quantity_sold + $locked->quantity,
                'status' => $remaining === 0 ? 'sold' : 'active',
            ]);

            $locked->update(['status' => 'paid', 'paid_at' => now()]);

            Audit::log('order.paid', 'Order', $locked->id, [
                'amount_xaf' => $locked->amount_xaf,
                'quantity' => $locked->quantity,
                'reference' => $reference,
            ]);
        });

        $order->refresh()->load(['listing', 'seller']);

        return response()->json([
            'data' => new OrderResource($order),
            'replayed' => $replayed,
        ]);
    }
}
