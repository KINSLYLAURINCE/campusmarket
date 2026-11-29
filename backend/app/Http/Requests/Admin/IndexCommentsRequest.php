<?php

namespace App\Http\Requests\Admin;

class IndexCommentsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'listing_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'sort' => ['sometimes', 'string', 'in:newest'],
        ]);
    }
}
