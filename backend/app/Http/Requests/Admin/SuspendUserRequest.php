<?php

namespace App\Http\Requests\Admin;

class SuspendUserRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'max:255'],
        ];
    }
}
