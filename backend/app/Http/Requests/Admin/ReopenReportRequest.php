<?php

namespace App\Http\Requests\Admin;

class ReopenReportRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'reason' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }
}
