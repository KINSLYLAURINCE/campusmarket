<?php

namespace App\Http\Requests\Admin;

class IndexReportsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'status' => ['sometimes', 'nullable', 'string', 'in:open,resolved,dismissed'],
            'sort' => ['sometimes', 'string', 'in:newest,status'],
        ]);
    }
}
