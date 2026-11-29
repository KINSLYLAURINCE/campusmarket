<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class TopUpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'amount_xaf' => ['required', 'integer', 'min:500', 'max:1000000'],
            'idempotency_key' => ['required', 'string', 'max:100'],
        ];
    }
}
