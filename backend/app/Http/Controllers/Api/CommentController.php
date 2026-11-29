<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreCommentRequest;
use App\Http\Resources\CommentResource;
use App\Models\Listing;
use App\Support\Audit;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class CommentController extends Controller
{
    public function index(Listing $listing): JsonResponse
    {
        Gate::authorize('view', $listing);

        return response()->json([
            'data' => CommentResource::collection($listing->comments()->with('user')->latest()->get()),
        ]);
    }

    public function store(StoreCommentRequest $request, Listing $listing): JsonResponse
    {
        Gate::authorize('view', $listing);

        $comment = $listing->comments()->create([
            'user_id' => $request->user()->id,
            'body' => $request->input('body'),
        ]);

        $comment->load('user');
        Audit::log('comment.created', 'Comment', $comment->id, ['listing_id' => $listing->id]);

        return response()->json(['data' => new CommentResource($comment)], 201);
    }
}
