<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DeleteListingRequest;
use App\Http\Requests\Admin\IndexListingsRequest;
use App\Http\Requests\Admin\RestoreListingRequest;
use App\Http\Requests\Admin\UpdateListingStatusRequest;
use App\Http\Resources\Admin\AdminListingResource;
use App\Models\Listing;
use App\Support\AdminGuard;
use App\Support\AdminPagination;
use App\Support\Audit;
use Illuminate\Http\JsonResponse;

class AdminListingController extends Controller
{
    public function index(IndexListingsRequest $request)
    {
        $filters = $request->validated();

        $query = Listing::query()
            ->with('user')
            ->withCount('reports')
            ->when(($filters['trashed'] ?? null) && filter_var($filters['trashed'], FILTER_VALIDATE_BOOLEAN), fn ($query) => $query->withTrashed())
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query
                ->where(fn ($query) => $query->where('title', 'like', '%'.$search.'%')->orWhere('description', 'like', '%'.$search.'%')))
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            ->when(($filters['reported'] ?? null) && filter_var($filters['reported'], FILTER_VALIDATE_BOOLEAN), fn ($query) => $query->has('reports'));

        $query->when(($filters['sort'] ?? null) === 'price', fn ($query) => $query->orderBy('price_xaf'))
            ->when(($filters['sort'] ?? null) === 'reports', fn ($query) => $query->orderByDesc('reports_count'))
            ->when(! in_array($filters['sort'] ?? null, ['price', 'reports'], true), fn ($query) => $query->latest());

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminListingResource::class
        );
    }

    public function show(Listing $adminListing): AdminListingResource
    {
        $target = $adminListing->load('user')->loadCount('reports');

        return new AdminListingResource($target);
    }

    public function updateStatus(UpdateListingStatusRequest $request, Listing $adminListing): AdminListingResource
    {
        $target = $adminListing;
        $status = $request->validated('status');

        if ($status === 'active') {
            AdminGuard::ensureListingCanBeActivated($target);
        }

        $previous = $target->status;
        $target->forceFill(['status' => $status])->save();

        Audit::log('listing.status_updated', 'listing', $target->id, [
            'from' => $previous,
            'to' => $status,
            'reason' => $request->validated('reason'),
        ]);

        return new AdminListingResource($target->load('user')->loadCount('reports'));
    }

    public function destroy(DeleteListingRequest $request, Listing $adminListing): JsonResponse
    {
        $target = $adminListing;
        $target->delete();

        Audit::log('listing.deleted', 'listing', $target->id, [
            'title' => $target->title,
            'reason' => $request->validated('reason'),
        ]);

        return response()->json(['message' => 'Notice removed from the marketplace.']);
    }

    public function restore(RestoreListingRequest $request, Listing $adminListing): AdminListingResource
    {
        $target = $adminListing;
        $target->restore();

        Audit::log('listing.restored', 'listing', $target->id, [
            'title' => $target->title,
            'reason' => $request->validated('reason'),
        ]);

        return new AdminListingResource($target->load('user')->loadCount('reports'));
    }
}
