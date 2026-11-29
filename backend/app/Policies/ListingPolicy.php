<?php

namespace App\Policies;

use App\Models\Listing;
use App\Models\User;

class ListingPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, Listing $listing): bool
    {
        return $listing->status === 'active'
            || ($user !== null && ($user->isAdmin() || $user->id === $listing->user_id));
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Listing $listing): bool
    {
        return $user->isAdmin() || $user->id === $listing->user_id;
    }

    public function delete(User $user, Listing $listing): bool
    {
        return $user->isAdmin() || $user->id === $listing->user_id;
    }

    public function report(User $user, Listing $listing): bool
    {
        return $user->id !== $listing->user_id;
    }

    public function moderate(User $user): bool
    {
        return $user->isAdmin();
    }
}
