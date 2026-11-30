<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class UpdateListingRequest extends FormRequest
{
    use RejectsProtectedAttributes;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:140'],
            'description' => ['sometimes', 'required', 'string', 'max:2000'],
            'price_xaf' => ['sometimes', 'required', 'integer', 'min:100', 'max:10000000'],
            'category' => ['sometimes', 'required', 'string', 'max:50'],
            'condition' => ['sometimes', 'required', 'string', 'in:New,Like new,Good,Fair'],
            'quantity' => ['sometimes', 'required', 'integer', 'min:0', 'max:10000'],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            ...$this->protectedAttributeRules(),
        ];
    }
}
