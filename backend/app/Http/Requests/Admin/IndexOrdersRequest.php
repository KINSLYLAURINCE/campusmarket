<?php

namespace App\Http\Requests\Admin;

class IndexOrdersRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'status' => ['sometimes', 'nullable', 'string', 'in:pending,paid,cancelled,refunded'],
            'buyer_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'seller_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'sort' => ['sometimes', 'string', 'in:newest,amount'],
        ]);
    }
}
