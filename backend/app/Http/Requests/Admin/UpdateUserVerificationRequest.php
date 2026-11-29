<?php

namespace App\Http\Requests\Admin;

class UpdateUserVerificationRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'is_verified' => ['required', 'boolean'],
        ];
    }
}
