<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'listing_id' => $this->listing_id,
            'listing_public_id' => $this->listing?->public_id,
            'listing_title' => $this->whenLoaded('listing', fn () => $this->listing?->title),
            'buyer_id' => $this->buyer_id,
            'buyer_public_id' => $this->buyer?->public_id,
            'seller_id' => $this->seller_id,
            'seller_public_id' => $this->seller?->public_id,
            'seller_name' => $this->whenLoaded('seller', fn () => $this->seller?->name),
            'quantity' => (int) $this->quantity,
            'unit_price_xaf' => (int) ($this->quantity > 0 ? $this->amount_xaf / $this->quantity : $this->amount_xaf),
            'amount_xaf' => (int) $this->amount_xaf,
            'status' => $this->status,
            'idempotency_key' => $this->idempotency_key,
            'paid_at' => $this->paid_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
