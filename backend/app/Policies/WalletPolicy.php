<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\User;
use App\Models\Wallet;

class WalletPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, Wallet $wallet): bool
    {
        return $user->isAdmin() || $user->id === $wallet->user_id;
    }

    public function topUp(User $user, Wallet $wallet): bool
    {
        return ! $user->isSuspended() && $user->id === $wallet->user_id;
    }

    public function update(User $user, Wallet $wallet): bool
    {
        return false;
    }

    public function delete(User $user, Wallet $wallet): bool
    {
        return false;
    }
}
