<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\AdminLoginOtp;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;

class AdminLoginOtpService
{
    private const OTP_TTL_MINUTES = 10;

    private const MAX_ATTEMPTS = 5;

    public function sendOtp(User $user, bool $remember = false): void
    {
        $email = $this->normalizeEmail($user->email);
        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        Cache::put($this->otpKey($email), [
            'hash' => Hash::make($otp),
            'expires_at' => now()->addMinutes(self::OTP_TTL_MINUTES)->timestamp,
            'remember' => $remember,
        ], self::OTP_TTL_MINUTES * 60);

        $user->notify(new AdminLoginOtp($otp, self::OTP_TTL_MINUTES));
    }

    public function consume(User $user, string $otp): ?bool
    {
        $email = $this->normalizeEmail($user->email);

        return Cache::lock('admin-login:verify:'.hash('sha256', $email), 10)
            ->block(5, function () use ($email, $otp): ?bool {
                $record = $this->readRecord($email);

                if (! $record || $this->attemptCount($email) >= self::MAX_ATTEMPTS) {
                    $this->invalidateOtp($email);

                    return null;
                }

                if (! Hash::check($otp, $record['hash'])) {
                    $this->recordFailedAttempt($email);

                    return null;
                }

                $this->forgetByEmail($email);

                return (bool) ($record['remember'] ?? false);
            });
    }

    private function normalizeEmail(string $email): string
    {
        return mb_strtolower(trim($email));
    }

    private function otpKey(string $email): string
    {
        return 'admin-login:otp:'.hash('sha256', $email);
    }

    private function attemptKey(string $email): string
    {
        return 'admin-login:attempts:'.hash('sha256', $email);
    }

    private function readRecord(string $email): ?array
    {
        $record = Cache::get($this->otpKey($email));

        if (
            ! is_array($record)
            || empty($record['hash'])
            || empty($record['expires_at'])
            || (int) $record['expires_at'] <= now()->timestamp
        ) {
            $this->invalidateOtp($email);

            return null;
        }

        return $record;
    }

    private function attemptCount(string $email): int
    {
        return (int) Cache::get($this->attemptKey($email), 0);
    }

    private function recordFailedAttempt(string $email): void
    {
        $key = $this->attemptKey($email);

        Cache::add($key, 0, self::OTP_TTL_MINUTES * 60);

        $attempts = Cache::increment($key);

        if (is_int($attempts) && $attempts >= self::MAX_ATTEMPTS) {
            $this->invalidateOtp($email);
        }
    }

    private function invalidateOtp(string $email): void
    {
        Cache::forget($this->otpKey($email));
    }

    private function forgetByEmail(string $email): void
    {
        Cache::forget($this->otpKey($email));
        Cache::forget($this->attemptKey($email));
    }
}
