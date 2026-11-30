<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\IndexListingsRequest;
use App\Http\Requests\Api\StoreListingRequest;
use App\Http\Requests\Api\StoreReportRequest;
use App\Http\Requests\Api\UpdateListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use App\Models\Report;
use App\Support\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class ListingController extends Controller
{
    public function index(IndexListingsRequest $request): JsonResponse
    {
        $perPage = max(1, min(50, $request->integer('per_page', 50)));
        $mine = filter_var($request->input('mine'), FILTER_VALIDATE_BOOLEAN);
        $query = Listing::query()->with('user');

        if (! $mine) {
            $query->where('status', 'active');
        }

        if ($request->filled('search')) {
            $search = '%'.$request->string('search').'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('title', 'like', $search)
                    ->orWhere('description', 'like', $search)
                    ->orWhere('category', 'like', $search);
            });
        }

        $category = trim($request->string('category')->toString());

        if ($category !== '' && strcasecmp($category, 'all') !== 0) {
            $query->where('category', $category);
        }

        if ($mine) {
            $user = $request->user();

            if (! $user) {
                return response()->json(['data' => []]);
            }

            $query->where('user_id', $user->id);
        }

        $sort = $request->string('sort')->toString();

        if ($sort === 'price-asc') {
            $query->orderBy('price_xaf');
        } elseif ($sort === 'price-desc') {
            $query->orderByDesc('price_xaf');
        } else {
            $query->latest();
        }

        return response()->json([
            'data' => ListingResource::collection($query->limit($perPage)->get()),
        ]);
    }

    public function show(Request $request, Listing $listing): JsonResponse
    {
        Gate::authorize('view', $listing);
        $listing->load('user');

        return response()->json(['data' => new ListingResource($listing)]);
    }

    public function store(StoreListingRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['user_id'] = $request->user()->id;
        $data['status'] = (int) $data['quantity'] > 0 ? 'active' : 'sold';

        if ($request->hasFile('image')) {
            $data['image_path'] = $this->storeImage($request);
        }

        $listing = Listing::create($data);
        $listing->load('user');

        Audit::log('listing.created', 'Listing', $listing->id, ['title' => $listing->title]);

        return response()->json(['data' => new ListingResource($listing)], 201);
    }

    public function update(UpdateListingRequest $request, Listing $listing): JsonResponse
    {
        Gate::authorize('update', $listing);
        $data = $request->validated();
        $quantity = array_key_exists('quantity', $data) ? (int) $data['quantity'] : (int) $listing->quantity;
        $data['status'] = $quantity > 0 ? 'active' : 'sold';

        if ($request->hasFile('image')) {
            $data['image_path'] = $this->storeImage($request);
        }

        $listing->update($data);
        $listing->load('user');

        Audit::log('listing.updated', 'Listing', $listing->id, ['status' => $listing->status]);

        return response()->json(['data' => new ListingResource($listing)]);
    }

    public function destroy(Listing $listing): JsonResponse
    {
        Gate::authorize('delete', $listing);

        Audit::log('listing.deleted', 'Listing', $listing->id, ['title' => $listing->title]);

        if ($listing->image_path) {
            Storage::disk('local')->delete($listing->image_path);
        }

        $listing->delete();

        return response()->json(['ok' => true]);
    }

    public function report(StoreReportRequest $request, Listing $listing): JsonResponse
    {
        Gate::authorize('report', $listing);

        $report = Report::firstOrCreate(
            ['listing_id' => $listing->id, 'reporter_id' => $request->user()->id],
            ['reason' => $request->input('reason')]
        );

        if ($report->wasRecentlyCreated) {
            $listing->increment('reports_count');
            Audit::log('listing.reported', 'Listing', $listing->id, ['reason' => $request->input('reason')]);
        }

        return response()->json(['ok' => true, 'replayed' => ! $report->wasRecentlyCreated]);
    }

    public function image(Listing $listing): Response
    {
        if (! $listing->image_path || ! Storage::disk('local')->exists($listing->image_path)) {
            abort(404);
        }

        $mime = Storage::disk('local')->mimeType($listing->image_path);

        if (! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            abort(415);
        }

        return response(Storage::disk('local')->get($listing->image_path), 200)
            ->header('Content-Type', $mime)
            ->header('Cache-Control', 'private, max-age=3600')
            ->header('X-Content-Type-Options', 'nosniff');
    }

    public static function hasValidImageSignature(Request $request): bool
    {
        $queryKeys = array_keys($request->query());
        sort($queryKeys);

        if ($queryKeys !== ['expires', 'signature']) {
            return false;
        }

        $expires = $request->query('expires');
        $signature = $request->query('signature');

        if (! is_string($expires) || ! ctype_digit($expires) || ! is_string($signature) || (int) $expires < now()->timestamp) {
            return false;
        }

        $routeListing = $request->route('listing');
        $publicId = $routeListing instanceof Listing ? $routeListing->public_id : $routeListing;

        if (! is_string($publicId) || $publicId === '') {
            return false;
        }

        foreach (['api.listings.image', 'api.v1.listings.image'] as $name) {
            $candidate = URL::temporarySignedRoute(
                $name,
                now()->setTimestamp((int) $expires),
                ['listing' => $publicId]
            );

            parse_str((string) parse_url($candidate, PHP_URL_QUERY), $query);

            if (
                isset($query['expires'], $query['signature'])
                && (int) $query['expires'] === (int) $expires
                && hash_equals((string) $query['signature'], $signature)
            ) {
                return true;
            }
        }

        return false;
    }

    private function storeImage(Request $request): string
    {
        $file = $request->file('image');
        $size = @getimagesize($file->getRealPath());

        if (! $size || ! in_array($size['mime'] ?? null, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            abort(422, 'The uploaded file is not a valid image.');
        }

        return $file->store('listings', 'local');
    }
}
