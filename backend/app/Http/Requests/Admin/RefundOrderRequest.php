<?php

namespace App\Http\Requests\Admin;

class RefundOrderRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'idempotency_key' => ['required', 'string', 'max:120'],
            'reason' => ['required', 'string', 'max:255'],
        ];
    }
}
