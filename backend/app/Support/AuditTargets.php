<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

final class AuditTargets
{
    private const TABLES = [
        'user' => 'users',
        'listing' => 'listings',
        'order' => 'orders',
        'report' => 'reports',
        'comment' => 'comments',
        'wallet' => 'wallets',
        'transaction' => 'transactions',
        'auditlog' => 'audit_logs',
    ];

    public static function publicId(?string $type, int|string|null $id): ?string
    {
        if ($type === null || $id === null) {
            return null;
        }

        $table = self::TABLES[strtolower($type)] ?? null;

        if ($table === null) {
            return null;
        }

        $publicId = DB::table($table)->where('id', $id)->value('public_id');

        return $publicId === null ? null : (string) $publicId;
    }
}
