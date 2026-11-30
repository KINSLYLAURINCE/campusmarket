<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

trait RejectsProtectedAttributes
{
    protected function protectedAttributeRules(): array
    {
        return [
            'role' => ['prohibited'],
            'is_admin' => ['prohibited'],
            'user_id' => ['prohibited'],
        ];
    }
}
