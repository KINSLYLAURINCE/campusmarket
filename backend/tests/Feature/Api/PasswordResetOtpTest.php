<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Notifications\PasswordResetOtp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetOtpTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Cache::flush();
        Notification::fake();
    }

    public function test_verification_otp_is_sent_to_existing_account(): void
    {
        $user = $this->makeUser();

        $otp = $this->requestOtp($user);

        $this->assertMatchesRegularExpression('/^\d{6}$/', $otp);
    }

    public function test_unknown_email_returns_generic_response_without_notification(): void
    {
        $this->postJson('/api/forgot-password', [
            'email' => 'missing@example.com',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'If the account exists, a verification code has been sent.');

        Notification::assertNothingSent();
    }

    public function test_otp_can_be_verified_and_used_to_reset_password(): void
    {
        $user = $this->makeUser();
        $otp = $this->requestOtp($user);

        $this->postJson('/api/verify-reset-otp', [
            'email' => $user->email,
            'otp' => $otp,
        ])->assertOk()->assertJsonPath('message', 'Verification code confirmed.');

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'otp' => $otp,
            'password' => 'NewStrongPass1!',
            'password_confirmation' => 'NewStrongPass1!',
        ])->assertOk()->assertJsonPath('message', 'Your password has been reset. You can now sign in.');

        $this->assertTrue(Hash::check('NewStrongPass1!', $user->fresh()->password));

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'otp' => $otp,
            'password' => 'AnotherStrongPass1!',
            'password_confirmation' => 'AnotherStrongPass1!',
        ])->assertUnprocessable()->assertJsonValidationErrors('otp');
    }

    public function test_wrong_otp_cannot_reset_password(): void
    {
        $user = $this->makeUser();
        $this->requestOtp($user);

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'otp' => '000000',
            'password' => 'NewStrongPass1!',
            'password_confirmation' => 'NewStrongPass1!',
        ])->assertUnprocessable()->assertJsonValidationErrors('otp');

        $this->assertTrue(Hash::check('StrongPass123!', $user->fresh()->password));
    }

    public function test_otp_expires_after_ttl(): void
    {
        $user = $this->makeUser();
        $otp = $this->requestOtp($user);

        try {
            Carbon::setTestNow(now()->addMinutes(11));

            $this->postJson('/api/reset-password', [
                'email' => $user->email,
                'otp' => $otp,
                'password' => 'NewStrongPass1!',
                'password_confirmation' => 'NewStrongPass1!',
            ])->assertUnprocessable()->assertJsonValidationErrors('otp');

            $this->assertTrue(Hash::check('StrongPass123!', $user->fresh()->password));
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_too_many_failed_attempts_invalidates_otp(): void
    {
        $user = $this->makeUser();
        $otp = $this->requestOtp($user);

        for ($attempt = 0; $attempt < 5; $attempt += 1) {
            $this->postJson('/api/verify-reset-otp', [
                'email' => $user->email,
                'otp' => '000000',
            ])->assertUnprocessable()->assertJsonValidationErrors('otp');
        }

        $this->postJson('/api/reset-password', [
            'email' => $user->email,
            'otp' => $otp,
            'password' => 'NewStrongPass1!',
            'password_confirmation' => 'NewStrongPass1!',
        ])->assertUnprocessable()->assertJsonValidationErrors('otp');
    }

    private function makeUser(): User
    {
        return User::factory()->create([
            'email' => 'reset@example.com',
            'password' => bcrypt('StrongPass123!'),
        ]);
    }

    private function requestOtp(User $user): string
    {
        $this->postJson('/api/forgot-password', [
            'email' => $user->email,
        ])
            ->assertOk()
            ->assertJsonPath('message', 'If the account exists, a verification code has been sent.');

        $otp = '';

        Notification::assertSentTo($user, PasswordResetOtp::class, function (PasswordResetOtp $notification) use (&$otp): bool {
            $otp = $notification->otp;

            return true;
        });

        return $otp;
    }
}
