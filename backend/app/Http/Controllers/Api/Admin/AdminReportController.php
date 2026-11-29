<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\IndexReportsRequest;
use App\Http\Requests\Admin\ReopenReportRequest;
use App\Http\Requests\Admin\ResolveReportRequest;
use App\Http\Resources\Admin\AdminReportResource;
use App\Models\Report;
use App\Support\AdminPagination;
use App\Support\Audit;

class AdminReportController extends Controller
{
    public function index(IndexReportsRequest $request)
    {
        $filters = $request->validated();

        $query = Report::query()
            ->with(['listing', 'reporter'])
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query
                ->where(fn ($query) => $query
                    ->where('reason', 'like', '%'.$search.'%')
                    ->orWhereHas('listing', fn ($query) => $query->where('title', 'like', '%'.$search.'%'))))
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status));

        $query->when(($filters['sort'] ?? null) === 'status', fn ($query) => $query->orderBy('status'))
            ->when(($filters['sort'] ?? null) !== 'status', fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminReportResource::class
        );
    }

    public function show(Report $report): AdminReportResource
    {
        return new AdminReportResource($report->load(['listing', 'reporter']));
    }

    public function resolve(ResolveReportRequest $request, Report $report): AdminReportResource
    {
        $target = $report;
        $resolution = $request->validated('resolution');

        $target->forceFill([
            'status' => $resolution,
            'resolved_by' => $request->user()->id,
            'resolved_at' => now(),
            'resolution_note' => $request->validated('resolution_note'),
        ])->save();

        Audit::log('report.resolved', 'report', $target->id, [
            'resolution' => $resolution,
            'note' => $request->validated('resolution_note'),
        ]);

        return new AdminReportResource($target->load(['listing', 'reporter']));
    }

    public function reopen(ReopenReportRequest $request, Report $report): AdminReportResource
    {
        $target = $report;

        $target->forceFill([
            'status' => 'open',
            'resolved_by' => null,
            'resolved_at' => null,
            'resolution_note' => null,
        ])->save();

        Audit::log('report.reopened', 'report', $target->id, [
            'reason' => $request->validated('reason'),
        ]);

        return new AdminReportResource($target->load(['listing', 'reporter']));
    }
}
