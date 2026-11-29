<?php

namespace App\Http\Requests\Admin;

class IndexUsersRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'role' => ['sometimes', 'nullable', 'string', 'in:member,admin'],
            'verified' => ['sometimes', 'nullable', 'boolean'],
            'suspended' => ['sometimes', 'nullable', 'boolean'],
            'sort' => ['sometimes', 'string', 'in:newest,name,role'],
        ]);
    }
}
