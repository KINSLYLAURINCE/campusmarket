<?php

namespace App\Support;

use Illuminate\Database\Eloquent\Builder;

final class PublicIds
{
    public static function resolve(string $modelClass, ?string $publicId): ?int
    {
        if ($publicId === null || $publicId === '') {
            return null;
        }

        $id = $modelClass::query()->where('public_id', $publicId)->value('id');

        return $id === null ? null : (int) $id;
    }

    public static function whereResolved(Builder $query, string $column, string $modelClass, ?string $publicId): void
    {
        $id = self::resolve($modelClass, $publicId);

        if ($id === null) {
            $query->whereRaw('1 = 0');

            return;
        }

        $query->where($column, $id);
    }
}
