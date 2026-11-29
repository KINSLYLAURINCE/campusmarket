<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminUserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $phone = $this->phone;
        $digits = $phone === null ? '' : preg_replace('/\D/', '', (string) $phone);

        return [
            'id' => $this->id,
            'public_id' => $this->public_id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'is_verified' => (bool) $this->is_verified,
            'phone_masked' => $digits === '' ? null : substr($digits, 0, 3).str_repeat('•', 9),
            'suspended' => $this->isSuspended(),
            'suspended_at' => $this->suspended_at,
            'listings_count' => $this->whenCounted('listings'),
            'orders_count' => $this->whenCounted('buyerOrders'),
            'reports_count' => $this->whenCounted('reports'),
            'created_at' => $this->created_at,
        ];
    }
}
