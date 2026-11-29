<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexTransactionsRequest;
use App\Http\Resources\Admin\AdminTransactionResource;
use App\Models\Order;
use App\Models\Transaction;
use App\Models\User;
use App\Support\AdminPagination;
use App\Support\PublicIds;

class AdminTransactionController extends Controller
{
    public function index(IndexTransactionsRequest $request)
    {
        $filters = $request->validated();

        $query = Transaction::query()
            ->with(['user', 'order'])
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query->where('reference', 'like', '%'.$search.'%'))
            ->when($filters['user_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'user_id', User::class, $publicId);
            })
            ->when($filters['order_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'order_id', Order::class, $publicId);
            })
            ->when($filters['type'] ?? null, fn ($query, string $type) => $query->where('type', $type));

        $query->when(($filters['sort'] ?? null) === 'amount', fn ($query) => $query->orderByDesc('amount_xaf'))
            ->when(($filters['sort'] ?? null) !== 'amount', fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminTransactionResource::class
        );
    }
}
