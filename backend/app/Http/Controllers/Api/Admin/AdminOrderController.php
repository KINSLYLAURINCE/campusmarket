<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CancelOrderRequest;
use App\Http\Requests\Admin\IndexOrdersRequest;
use App\Http\Requests\Admin\RefundOrderRequest;
use App\Http\Resources\Admin\AdminOrderResource;
use App\Models\Order;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use App\Support\AdminGuard;
use App\Support\AdminPagination;
use App\Support\Audit;
use App\Support\PublicIds;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminOrderController extends Controller
{
    public function index(IndexOrdersRequest $request)
    {
        $filters = $request->validated();

        $query = Order::query()
            ->with(['buyer', 'seller', 'listing'])
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query
                ->where(fn ($query) => $query
                    ->whereHas('listing', fn ($query) => $query->where('title', 'like', '%'.$search.'%'))
                    ->orWhereHas('buyer', fn ($query) => $query->where('name', 'like', '%'.$search.'%'))
                    ->orWhereHas('seller', fn ($query) => $query->where('name', 'like', '%'.$search.'%'))))
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            ->when($filters['buyer_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'buyer_id', User::class, $publicId);
            })
            ->when($filters['seller_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'seller_id', User::class, $publicId);
            });

        $query->when(($filters['sort'] ?? null) === 'amount', fn ($query) => $query->orderByDesc('amount_xaf'))
            ->when(($filters['sort'] ?? null) !== 'amount', fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminOrderResource::class
        );
    }

    public function show(Order $order): AdminOrderResource
    {
        return new AdminOrderResource($order->loadMissing(['buyer', 'seller', 'listing']));
    }

    public function cancel(CancelOrderRequest $request, Order $order): AdminOrderResource
    {
        $target = $order->loadMissing(['buyer', 'seller', 'listing']);
        AdminGuard::ensureOrderCancellable($target);

        $target->forceFill(['status' => 'cancelled'])->save();

        Audit::log('order.cancelled', 'order', $target->id, [
            'reason' => $request->validated('reason'),
        ]);

        return new AdminOrderResource($target);
    }

    public function refund(RefundOrderRequest $request, Order $order): JsonResponse
    {
        $key = $request->validated('idempotency_key');
        $reason = $request->validated('reason');

        $result = DB::transaction(function () use ($order, $key, $reason): array {
            $target = Order::query()->lockForUpdate()->findOrFail($order->id);
            $reference = 'refund:'.$key;
            $existing = Transaction::query()->lockForUpdate()->where('reference', $reference)->first();

            if ($existing) {
                if ($existing->order_id !== $target->id || $existing->user_id !== $target->buyer_id) {
                    throw ValidationException::withMessages([
                        'idempotency_key' => 'This idempotency key belongs to another refund.',
                    ]);
                }

                return ['order' => $target, 'replayed' => true];
            }

            AdminGuard::ensureOrderRefundable($target);

            $buyerWallet = Wallet::query()->lockForUpdate()->where('user_id', $target->buyer_id)->firstOrFail();
            $sellerWallet = Wallet::query()->lockForUpdate()->where('user_id', $target->seller_id)->firstOrFail();
            AdminGuard::ensureSellerCanRefund($sellerWallet, (int) $target->amount_xaf);

            $buyerWallet->forceFill(['balance_xaf' => $buyerWallet->balance_xaf + $target->amount_xaf])->save();
            $sellerWallet->forceFill(['balance_xaf' => $sellerWallet->balance_xaf - $target->amount_xaf])->save();

            Transaction::create([
                'user_id' => $target->buyer_id,
                'order_id' => $target->id,
                'type' => 'refund',
                'amount_xaf' => $target->amount_xaf,
                'balance_after_xaf' => $buyerWallet->balance_xaf,
                'reference' => $reference,
            ]);

            Transaction::create([
                'user_id' => $target->seller_id,
                'order_id' => $target->id,
                'type' => 'refund_debit',
                'amount_xaf' => -$target->amount_xaf,
                'balance_after_xaf' => $sellerWallet->balance_xaf,
                'reference' => 'refund-seller:'.$key,
            ]);

            $target->forceFill(['status' => 'refunded'])->save();

            Audit::log('order.refunded', 'order', $target->id, [
                'amount_xaf' => (int) $target->amount_xaf,
                'reason' => $reason,
                'idempotency_key' => $key,
            ]);

            return ['order' => $target, 'replayed' => false];
        });

        return response()->json([
            'data' => new AdminOrderResource($result['order']->load(['buyer', 'seller', 'listing'])),
            'replayed' => $result['replayed'],
        ]);
    }
}
