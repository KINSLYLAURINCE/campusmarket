<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WalletResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'user_id' => $this->user_id,
            'user_public_id' => $this->user?->public_id,
            'balance_xaf' => (int) $this->balance_xaf,
            'currency' => 'XAF',
            'transactions' => $this->when(
                $this->relationLoaded('transactions'),
                fn () => TransactionResource::collection($this->transactions)
            ),
        ];
    }
}
