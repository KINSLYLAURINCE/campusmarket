<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminCommentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'listing_id' => $this->listing_id,
            'listing_public_id' => $this->listing?->public_id,
            'listing_title' => $this->whenLoaded('listing', fn () => $this->listing->title),
            'user_id' => $this->user_id,
            'author_public_id' => $this->user?->public_id,
            'author_name' => $this->whenLoaded('user', fn () => $this->user->name),
            'body' => $this->body,
            'created_at' => $this->created_at,
        ];
    }
}
