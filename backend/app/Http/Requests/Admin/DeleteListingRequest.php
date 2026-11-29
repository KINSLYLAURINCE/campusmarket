<?php

namespace App\Http\Requests\Admin;

class DeleteListingRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
