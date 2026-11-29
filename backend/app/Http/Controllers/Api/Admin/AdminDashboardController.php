<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexAuditLogsRequest;
use App\Http\Resources\Admin\AdminAuditLogResource;
use App\Http\Resources\Admin\AdminMetricsResource;
use App\Models\AuditLog;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Report;
use App\Models\User;
use App\Models\Wallet;

class AdminDashboardController extends Controller
{
    public function index(IndexAuditLogsRequest $request): AdminMetricsResource
    {
        $recentLogs = AuditLog::query()->with('actor')->latest()->limit(10)->get();

        return new AdminMetricsResource([
            'users' => User::query()->count(),
            'listings' => Listing::query()->count(),
            'orders' => Order::query()->count(),
            'reports' => Report::query()->count(),
            'pending_reports' => Report::query()->where('status', 'open')->count(),
            'open_reports' => Report::query()->where('status', 'open')->count(),
            'total_balance_xaf' => (int) Wallet::query()->sum('balance_xaf'),
            'recent_audit_logs' => [
                'data' => AdminAuditLogResource::collection($recentLogs),
            ],
        ]);
    }
}
