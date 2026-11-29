<?php

namespace App\Http\Requests\Admin;

class IndexTransactionsRequest extends AdminIndexRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'user_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'order_public_id' => ['sometimes', 'nullable', 'string', 'max:36'],
            'type' => ['sometimes', 'nullable', 'string', 'in:topup,payment,sale,refund,refund_debit'],
            'sort' => ['sometimes', 'string', 'in:newest,amount'],
        ]);
    }
}
