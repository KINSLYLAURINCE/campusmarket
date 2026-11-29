<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'title' => $this->title,
            'seller_id' => $this->user_id,
            'seller_public_id' => $this->user?->public_id,
            'seller_name' => $this->whenLoaded('user', fn () => $this->user->name),
            'status' => $this->status,
            'quantity' => (int) $this->quantity,
            'quantity_sold' => (int) $this->quantity_sold,
            'price_xaf' => (int) $this->price_xaf,
            'category' => $this->category,
            'reports_count' => $this->whenCounted('reports', fn () => (int) $this->reports_count),
            'image_url' => $this->image_url,
            'trashed' => $this->trashed(),
            'created_at' => $this->created_at,
        ];
    }
}
