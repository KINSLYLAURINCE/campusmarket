<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\TopUpRequest;
use App\Http\Resources\WalletResource;
use App\Models\Transaction;
use App\Models\Wallet;
use App\Support\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class WalletController extends Controller
{
    public function index(): JsonResponse
    {
        $wallet = Wallet::where('user_id', auth()->id())
            ->with(['transactions' => fn ($query) => $query->latest()])
            ->firstOrFail();

        return response()->json(['data' => new WalletResource($wallet)]);
    }

    public function topUp(TopUpRequest $request): JsonResponse
    {
        $key = $request->string('idempotency_key')->toString();
        $amount = (int) $request->integer('amount_xaf');
        $reference = 'topup:'.$key;

        $existing = Transaction::where('reference', $reference)->first();

        if ($existing) {
            abort_unless($existing->user_id === auth()->id(), 422, 'That idempotency key is already in use.');
            abort_unless((int) $existing->amount_xaf === $amount, 422, 'That idempotency key is already in use.');

            return $this->walletResponse(auth()->id(), true);
        }

        $replayed = false;

        DB::transaction(function () use ($reference, $amount, &$replayed): void {
            $wallet = Wallet::where('user_id', auth()->id())->lockForUpdate()->firstOrFail();

            $duplicate = Transaction::where('reference', $reference)->lockForUpdate()->first();

            if ($duplicate) {
                abort_unless($duplicate->user_id === auth()->id(), 422, 'That idempotency key is already in use.');
                abort_unless((int) $duplicate->amount_xaf === $amount, 422, 'That idempotency key is already in use.');
                $replayed = true;

                return;
            }

            $balance = $wallet->balance_xaf + $amount;
            $wallet->update(['balance_xaf' => $balance]);

            Transaction::create([
                'user_id' => $wallet->user_id,
                'type' => 'topup',
                'amount_xaf' => $amount,
                'balance_after_xaf' => $balance,
                'reference' => $reference,
            ]);

            Audit::log('wallet.topup', 'Wallet', $wallet->id, [
                'amount_xaf' => $amount,
                'reference' => $reference,
            ]);
        });

        return $this->walletResponse(auth()->id(), $replayed);
    }

    private function walletResponse(int $userId, bool $replayed): JsonResponse
    {
        $wallet = Wallet::where('user_id', $userId)
            ->with(['transactions' => fn ($query) => $query->latest()])
            ->firstOrFail();

        return response()->json([
            'data' => new WalletResource($wallet),
            'replayed' => $replayed,
        ]);
    }
}
