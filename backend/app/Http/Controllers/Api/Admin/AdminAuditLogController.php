<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexAuditLogsRequest;
use App\Http\Resources\Admin\AdminAuditLogResource;
use App\Models\AuditLog;
use App\Models\User;
use App\Support\AdminPagination;
use App\Support\PublicIds;

class AdminAuditLogController extends Controller
{
    public function index(IndexAuditLogsRequest $request)
    {
        $filters = $request->validated();

        $query = AuditLog::query()
            ->with('actor')
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query->where('action', 'like', '%'.$search.'%'))
            ->when($filters['action'] ?? null, fn ($query, string $action) => $query->where('action', $action))
            ->when($filters['actor_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'actor_id', User::class, $publicId);
            })
            ->when($filters['from'] ?? null, fn ($query, string $from) => $query->where('created_at', '>=', $from))
            ->when($filters['to'] ?? null, fn ($query, string $to) => $query->where('created_at', '<=', $to))
            ->latest();

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminAuditLogResource::class
        );
    }

    public function show(AuditLog $auditLog): AdminAuditLogResource
    {
        return new AdminAuditLogResource($auditLog->loadMissing('actor'));
    }
}
