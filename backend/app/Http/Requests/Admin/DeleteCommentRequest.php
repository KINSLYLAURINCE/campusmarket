<?php

namespace App\Http\Requests\Admin;

class DeleteCommentRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
