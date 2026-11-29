<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'listing_id' => $this->listing_id,
            'listing_public_id' => $this->listing?->public_id,
            'listing_title' => $this->whenLoaded('listing', fn () => $this->listing->title),
            'buyer_id' => $this->buyer_id,
            'buyer_public_id' => $this->buyer?->public_id,
            'buyer_name' => $this->whenLoaded('buyer', fn () => $this->buyer->name),
            'seller_id' => $this->seller_id,
            'seller_public_id' => $this->seller?->public_id,
            'seller_name' => $this->whenLoaded('seller', fn () => $this->seller->name),
            'quantity' => (int) $this->quantity,
            'amount_xaf' => (int) $this->amount_xaf,
            'status' => $this->status,
            'paid_at' => $this->paid_at,
            'created_at' => $this->created_at,
        ];
    }
}
