<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\PasswordResetOtp;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class PasswordResetService
{
    private const OTP_TTL_MINUTES = 10;

    private const MAX_ATTEMPTS = 5;

    public function sendOtp(string $email): void
    {
        $email = $this->normalizeEmail($email);
        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $hash = Hash::make($otp);
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            return;
        }

        Cache::put($this->otpKey($email), [
            'hash' => $hash,
            'expires_at' => now()->addMinutes(self::OTP_TTL_MINUTES)->timestamp,
        ], self::OTP_TTL_MINUTES * 60);
        Cache::forget($this->attemptKey($email));

        $user->notify(new PasswordResetOtp($otp, self::OTP_TTL_MINUTES));
    }

    public function verifyOtp(string $email, string $otp): bool
    {
        $email = $this->normalizeEmail($email);
        $record = $this->readRecord($email);

        if (! $record) {
            return false;
        }

        if (Hash::check($otp, $record['hash'])) {
            return true;
        }

        $this->recordFailedAttempt($email);

        return false;
    }

    public function resetPassword(string $email, string $otp, string $password, ?Request $request = null): bool
    {
        $email = $this->normalizeEmail($email);
        $record = $this->readRecord($email);

        if (! $record || ! Hash::check($otp, $record['hash'])) {
            $this->recordFailedAttempt($email);

            return false;
        }

        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            $this->forget($email);

            return false;
        }

        $user->forceFill([
            'password' => Hash::make($password),
            'remember_token' => Str::random(60),
        ])->save();

        event(new PasswordReset($user));
        $user->tokens()->delete();
        $this->forget($email);

        if ($request?->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            Auth::forgetGuards();
        }

        return true;
    }

    private function normalizeEmail(string $email): string
    {
        return mb_strtolower(trim($email));
    }

    private function otpKey(string $email): string
    {
        return 'password-reset:otp:'.hash('sha256', $email);
    }

    private function attemptKey(string $email): string
    {
        return 'password-reset:attempts:'.hash('sha256', $email);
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
            $this->forget($email);

            return null;
        }

        return $record;
    }

    private function recordFailedAttempt(string $email): void
    {
        $attempts = (int) Cache::get($this->attemptKey($email), 0) + 1;

        if ($attempts >= self::MAX_ATTEMPTS) {
            $this->forget($email);

            return;
        }

        Cache::put($this->attemptKey($email), $attempts, self::OTP_TTL_MINUTES * 60);
    }

    private function forget(string $email): void
    {
        Cache::forget($this->otpKey($email));
        Cache::forget($this->attemptKey($email));
    }
}
