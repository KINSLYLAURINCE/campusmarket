<?php

namespace App\Http\Requests\Admin;

class IndexAuditLogsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'action' => ['sometimes', 'nullable', 'string', 'max:120'],
            'actor_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'from' => ['sometimes', 'nullable', 'date'],
            'to' => ['sometimes', 'nullable', 'date', 'after_or_equal:from'],
            'sort' => ['sometimes', 'string', 'in:newest'],
        ]);
    }
}
