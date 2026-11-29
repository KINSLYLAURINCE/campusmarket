<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'title' => $this->title,
            'description' => $this->description,
            'price_xaf' => (int) $this->price_xaf,
            'category' => $this->category,
            'condition' => $this->condition,
            'status' => $this->status,
            'quantity' => (int) $this->quantity,
            'quantity_sold' => (int) $this->quantity_sold,
            'image_url' => $this->image_url,
            'art' => 'bag',
            'seller_id' => $this->user_id,
            'seller_public_id' => $this->user?->public_id,
            'seller_name' => $this->user?->name,
            'verified' => (bool) $this->user?->is_verified,
            'reports' => (int) $this->reports_count,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
