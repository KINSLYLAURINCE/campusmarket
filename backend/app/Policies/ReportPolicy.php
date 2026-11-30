<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Report;
use App\Models\User;

class ReportPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, Report $report): bool
    {
        return $user->isAdmin() || $user->id === $report->reporter_id;
    }

    public function create(User $user): bool
    {
        return ! $user->isSuspended();
    }

    public function resolve(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }

    public function reopen(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }

    public function delete(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }
}
