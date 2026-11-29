<?php

namespace App\Http\Requests\Admin;

class IndexWalletsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'sort' => ['sometimes', 'string', 'in:newest,balance'],
        ]);
    }
}
