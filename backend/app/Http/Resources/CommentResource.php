<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CommentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'listing_id' => $this->listing_id,
            'listing_public_id' => $this->listing?->public_id,
            'author_id' => $this->user_id,
            'author_public_id' => $this->user?->public_id,
            'author' => $this->user?->name,
            'body' => $this->body,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
