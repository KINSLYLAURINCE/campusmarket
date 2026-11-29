<?php

namespace App\Support;

use App\Models\Listing;
use App\Models\Order;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Validation\ValidationException;

class AdminGuard
{
    public static function ensureNotSelf(User $actor, User $target, string $field): void
    {
        if ($actor->id === $target->id) {
            throw ValidationException::withMessages([
                $field => 'You cannot perform this action on your own account.',
            ]);
        }
    }

    public static function lockAdminsForUpdate()
    {
        return User::query()
            ->where('role', 'admin')
            ->lockForUpdate()
            ->get();
    }

    public static function lockActiveAdminsForUpdate()
    {
        return User::query()
            ->where('role', 'admin')
            ->whereNull('suspended_at')
            ->lockForUpdate()
            ->get();
    }

    public static function ensureNotLastAdmin(User $target, string $role, $admins = null): void
    {
        if ($target->role !== 'admin' || $role === 'admin') {
            return;
        }

        $count = $admins ? $admins->count() : User::query()->where('role', 'admin')->count();

        if ($count <= 1) {
            throw ValidationException::withMessages([
                'role' => 'The final administrator cannot be demoted.',
            ]);
        }
    }

    public static function ensureNotLastActiveAdmin(User $target, $admins = null): void
    {
        if ($target->role !== 'admin' || $target->isSuspended()) {
            return;
        }

        $count = $admins
            ? $admins->count()
            : User::query()->where('role', 'admin')->whereNull('suspended_at')->count();

        if ($count <= 1) {
            throw ValidationException::withMessages([
                'user' => 'The final active administrator cannot be suspended.',
            ]);
        }
    }

    public static function ensureListingCanBeActivated(Listing $listing): void
    {
        if ((int) $listing->quantity <= 0) {
            throw ValidationException::withMessages([
                'status' => 'A sold-out notice cannot be activated.',
            ]);
        }
    }

    public static function ensureOrderCancellable(Order $order): void
    {
        if ($order->status !== 'pending') {
            throw ValidationException::withMessages([
                'order' => 'Only pending orders can be cancelled.',
            ]);
        }
    }

    public static function ensureOrderRefundable(Order $order): void
    {
        if ($order->status !== 'paid') {
            throw ValidationException::withMessages([
                'order' => 'Only paid orders can be refunded.',
            ]);
        }
    }

    public static function ensureSellerCanRefund(Wallet $wallet, int $amount): void
    {
        if ((int) $wallet->balance_xaf < $amount) {
            throw ValidationException::withMessages([
                'order' => 'The seller wallet does not have enough balance for this refund.',
            ]);
        }
    }
}
