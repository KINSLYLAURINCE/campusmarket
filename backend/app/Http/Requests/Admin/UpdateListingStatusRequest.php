<?php

namespace App\Http\Requests\Admin;

class UpdateListingStatusRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', 'string', 'in:active,sold,hidden'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
