<?php

namespace App\Http\Requests\Admin;

abstract class AdminIndexRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'search' => ['sometimes', 'nullable', 'string', 'max:120'],
        ];
    }
}
