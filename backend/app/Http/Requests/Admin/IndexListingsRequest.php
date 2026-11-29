<?php

namespace App\Http\Requests\Admin;

class IndexListingsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'status' => ['sometimes', 'nullable', 'string', 'in:active,sold,hidden'],
            'reported' => ['sometimes', 'nullable', 'boolean'],
            'trashed' => ['sometimes', 'nullable', 'boolean'],
            'sort' => ['sometimes', 'string', 'in:newest,price,reports'],
        ]);
    }
}
