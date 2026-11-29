<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminTransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'user_id' => $this->user_id,
            'user_public_id' => $this->user?->public_id,
            'user_name' => $this->whenLoaded('user', fn () => $this->user->name),
            'order_id' => $this->order_id,
            'order_public_id' => $this->order?->public_id,
            'type' => $this->type,
            'amount_xaf' => (int) $this->amount_xaf,
            'balance_after_xaf' => (int) $this->balance_after_xaf,
            'reference' => $this->reference,
            'created_at' => $this->created_at,
        ];
    }
}
