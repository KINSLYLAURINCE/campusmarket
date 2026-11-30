<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    use RejectsProtectedAttributes;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'listing_public_id' => ['required', 'string', 'uuid', Rule::exists('listings', 'public_id')->whereNull('deleted_at')],
            'quantity' => ['required', 'integer', 'min:1', 'max:10000'],
            'idempotency_key' => ['required', 'string', 'max:100'],
            ...$this->protectedAttributeRules(),
        ];
    }
}
