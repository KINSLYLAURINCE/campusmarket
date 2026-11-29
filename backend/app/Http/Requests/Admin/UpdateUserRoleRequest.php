<?php

namespace App\Http\Requests\Admin;

class UpdateUserRoleRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'role' => ['required', 'string', 'in:member,admin'],
        ];
    }
}
