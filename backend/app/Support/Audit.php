<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Request;

class Audit
{
    public static function log(
        string $action,
        string $targetType,
        ?int $targetId = null,
        array $meta = [],
        ?User $actor = null
    ): void {
        AuditLog::create([
            'actor_id' => ($actor ?? Request::user())?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'meta' => $meta,
            'ip' => Request::ip(),
            'user_agent' => Request::userAgent(),
        ]);
    }
}
