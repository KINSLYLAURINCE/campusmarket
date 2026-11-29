<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminPagination
{
    public static function respond(LengthAwarePaginator $paginator, string $resourceClass): AnonymousResourceCollection
    {
        return $resourceClass::collection($paginator);
    }

    public static function perPage(int $default = 15): int
    {
        return max(1, min(50, $default));
    }

    public static function resourceClass(string $class): string
    {
        return is_subclass_of($class, JsonResource::class) ? $class : JsonResource::class;
    }
}
