<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\DeleteCommentRequest;
use App\Http\Requests\Admin\IndexCommentsRequest;
use App\Http\Resources\Admin\AdminCommentResource;
use App\Models\Comment;
use App\Models\Listing;
use App\Support\AdminPagination;
use App\Support\Audit;
use App\Support\PublicIds;
use Illuminate\Http\JsonResponse;

class AdminCommentController extends Controller
{
    public function index(IndexCommentsRequest $request)
    {
        $filters = $request->validated();

        $query = Comment::query()
            ->with(['listing', 'user'])
            ->when($filters['search'] ?? null, fn ($query, string $search) => $query->where('body', 'like', '%'.$search.'%'))
            ->when($filters['listing_public_id'] ?? null, function ($query, string $publicId): void {
                PublicIds::whereResolved($query, 'listing_id', Listing::class, $publicId);
            })
            ->latest();

        return AdminPagination::respond(
            $query->paginate((int) ($filters['per_page'] ?? 15)),
            AdminCommentResource::class
        );
    }

    public function show(Comment $comment): AdminCommentResource
    {
        return new AdminCommentResource($comment->load(['listing', 'user']));
    }

    public function destroy(DeleteCommentRequest $request, Comment $comment): JsonResponse
    {
        $target = $comment;
        $meta = [
            'body' => $target->body,
            'listing_id' => $target->listing_id,
            'author_id' => $target->user_id,
            'reason' => $request->validated('reason'),
        ];
        $target->delete();

        Audit::log('comment.deleted', 'comment', $comment->id, $meta);

        return response()->json(['message' => 'Comment removed.']);
    }
}
