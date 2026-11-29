<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexUsersRequest;
use App\Http\Requests\Admin\SuspendUserRequest;
use App\Http\Requests\Admin\UnsuspendUserRequest;
use App\Http\Requests\Admin\UpdateUserRoleRequest;
use App\Http\Requests\Admin\UpdateUserVerificationRequest;
use App\Http\Resources\Admin\AdminUserResource;
use App\Models\User;
use App\Support\AdminGuard;
use App\Support\AdminPagination;
use App\Support\Audit;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    public function index(IndexUsersRequest $request)
    {
        $filters = $request->validated();

        $query = User::query()
            ->withCount(['listings', 'buyerOrders', 'reports'])
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query
                ->where(fn ($query) => $query->where('name', 'like', '%'.$search.'%')->orWhere('email', 'like', '%'.$search.'%')))
            ->when($filters['role'] ?? null, fn ($query, string $role) => $query->where('role', $role))
            ->when(array_key_exists('verified', $filters) && $filters['verified'] !== null, fn ($query) => $query
                ->where('is_verified', filter_var($filters['verified'], FILTER_VALIDATE_BOOLEAN)))
            ->when(array_key_exists('suspended', $filters) && $filters['suspended'] !== null, fn ($query) => filter_var($filters['suspended'], FILTER_VALIDATE_BOOLEAN)
                ? $query->whereNotNull('suspended_at')
                : $query->whereNull('suspended_at'));

        $query->when(($filters['sort'] ?? null) === 'name', fn ($query) => $query->orderBy('name'))
            ->when(($filters['sort'] ?? null) === 'role', fn ($query) => $query->orderBy('role'))
            ->when(! in_array($filters['sort'] ?? null, ['name', 'role'], true), fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminUserResource::class
        );
    }

    public function show(User $user): AdminUserResource
    {
        $target = $user->loadCount(['listings', 'buyerOrders', 'reports']);

        return new AdminUserResource($target);
    }

    public function updateRole(UpdateUserRoleRequest $request, User $user): AdminUserResource
    {
        return DB::transaction(function () use ($request, $user) {
            $admins = AdminGuard::lockAdminsForUpdate();
            $target = $user;
            AdminGuard::ensureNotSelf($request->user(), $target, 'role');
            AdminGuard::ensureNotLastAdmin($target, $request->validated('role'), $admins);

            $previous = $target->role;
            $target->forceFill(['role' => $request->validated('role')])->save();

            Audit::log('user.role_updated', 'user', $target->id, [
                'from' => $previous,
                'to' => $target->role,
            ]);

            return new AdminUserResource($target);
        });
    }

    public function updateVerification(UpdateUserVerificationRequest $request, User $user): AdminUserResource
    {
        $target = $user;
        AdminGuard::ensureNotSelf($request->user(), $target, 'user');

        $previous = (bool) $target->is_verified;
        $target->forceFill(['is_verified' => $request->validated('is_verified')])->save();

        Audit::log('user.verification_updated', 'user', $target->id, [
            'from' => $previous,
            'to' => (bool) $target->is_verified,
        ]);

        return new AdminUserResource($target);
    }

    public function suspend(SuspendUserRequest $request, User $user): AdminUserResource
    {
        return DB::transaction(function () use ($request, $user) {
            $admins = AdminGuard::lockActiveAdminsForUpdate();
            $target = $user;
            AdminGuard::ensureNotSelf($request->user(), $target, 'user');

            if ($target->isSuspended()) {
                throw ValidationException::withMessages([
                    'user' => 'This account is already suspended.',
                ]);
            }

            AdminGuard::ensureNotLastActiveAdmin($target, $admins);

            $target->forceFill(['suspended_at' => now()])->save();

            Audit::log('user.suspended', 'user', $target->id, [
                'reason' => $request->validated('reason'),
            ]);

            return new AdminUserResource($target);
        });
    }

    public function unsuspend(UnsuspendUserRequest $request, User $user): AdminUserResource
    {
        $target = $user;

        $target->forceFill(['suspended_at' => null])->save();

        Audit::log('user.unsuspended', 'user', $target->id, [
            'reason' => $request->validated('reason'),
        ]);

        return new AdminUserResource($target);
    }
}
