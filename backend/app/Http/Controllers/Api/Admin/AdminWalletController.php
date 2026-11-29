<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexWalletsRequest;
use App\Http\Resources\Admin\AdminWalletResource;
use App\Models\User;
use App\Models\Wallet;
use App\Support\AdminPagination;

class AdminWalletController extends Controller
{
    public function index(IndexWalletsRequest $request)
    {
        $filters = $request->validated();

        $query = Wallet::query()
            ->with('user')
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query
                ->whereHas('user', fn ($query) => $query
                    ->where('name', 'like', '%'.$search.'%')
                    ->orWhere('email', 'like', '%'.$search.'%')));

        $query->when(($filters['sort'] ?? null) === 'balance', fn ($query) => $query->orderByDesc('balance_xaf'))
            ->when(($filters['sort'] ?? null) !== 'balance', fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminWalletResource::class
        );
    }

    public function show(User $user): AdminWalletResource
    {
        $wallet = Wallet::query()->with('user')->where('user_id', $user->id)->firstOrFail();

        return new AdminWalletResource($wallet);
    }
}
