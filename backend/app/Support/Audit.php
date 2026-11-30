<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Support\Facades\Request;

class Audit
{
    private const SENSITIVE_KEY = '/(password|passwd|otp|code|token|secret|authorization|api[_-]?key)/i';

    private const SENSITIVE_VALUE = '/\b(password|passwd|otp|token|secret|authorization|api[_-]?key)\b\s*[:=]\s*[^\s,;}]+/i';

    public static function log(
        string $action,
        string $targetType,
        ?int $targetId = null,
        array $meta = [],
        ?User $actor = null
    ): void {
        $actor ??= Request::user();

        AuditLog::create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'meta' => self::sanitizeMeta($meta, $actor, $action),
            'ip' => self::hashIp(Request::ip()),
            'user_agent' => self::hashUserAgent(Request::userAgent()),
        ]);
    }

    public static function sanitizeMeta(array $meta, ?User $actor = null, string $action = ''): array
    {
        $keepEmail = $actor?->isAdmin() === true || str_starts_with($action, 'admin_');

        return self::sanitizeValues($meta, $keepEmail);
    }

    private static function sanitizeValues(array $values, bool $keepEmail): array
    {
        $sanitized = [];

        foreach ($values as $key => $value) {
            if (is_string($key) && preg_match(self::SENSITIVE_KEY, $key) === 1) {
                continue;
            }

            if (is_string($key) && strcasecmp($key, 'email') === 0 && ! $keepEmail) {
                continue;
            }

            $sanitized[$key] = is_array($value)
                ? self::sanitizeValues($value, $keepEmail)
                : self::sanitizeValue($value);
        }

        return $sanitized;
    }

    private static function sanitizeValue(mixed $value): mixed
    {
        if (! is_string($value)) {
            return $value;
        }

        return preg_replace(self::SENSITIVE_VALUE, '$1=[redacted]', $value) ?? '[redacted]';
    }

    private static function hashIp(?string $ip): ?string
    {
        if ($ip === null || $ip === '') {
            return null;
        }

        return substr(hash('sha256', $ip), 0, 32);
    }

    private static function hashUserAgent(?string $userAgent): ?string
    {
        if ($userAgent === null || $userAgent === '') {
            return null;
        }

        return hash('sha256', $userAgent);
    }
}
