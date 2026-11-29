<?php

namespace App\Http\Requests\Admin;

class ResolveReportRequest extends AdminRequest
{
    public function rules(): array
    {
        return [
            'resolution' => ['required', 'string', 'in:resolved,dismissed'],
            'resolution_note' => ['required', 'string', 'max:1000'],
        ];
    }
}
