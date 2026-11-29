<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Notifications\AdminLoginOtp;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminLoginOtpTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.demo.admin_email' => 'admin-otp@example.com',
            'services.demo.admin_password' => 'AdminPass123!',
        ]);
        Cache::flush();
        Notification::fake();
    }

    public function test_admin_login_requires_two_factor_otp_without_creating_session(): void
    {
        $admin = $this->makeAdmin();

        $this->postJson('/api/login', [
            'email' => $admin->email,
            'password' => config('services.demo.admin_password'),
        ])
            ->assertOk()
            ->assertJsonPath('two_factor_required', true)
            ->assertJsonPath('email', $admin->email)
            ->assertJsonPath('message', 'A verification code has been sent to your email address.');

        $this->assertGuest();
        Notification::assertSentTo($admin, AdminLoginOtp::class);
    }

    public function test_legacy_web_login_cannot_authenticate_admin_without_otp(): void
    {
        $admin = $this->makeAdmin();

        $this->postJson('/login', [
            'email' => $admin->email,
            'password' => config('services.demo.admin_password'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->assertGuest();
        Notification::assertNothingSent();
    }

    public function test_valid_admin_otp_creates_authenticated_session(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $admin->id);

        $this->assertAuthenticatedAs($admin);

        $this->getJson('/api/session')
            ->assertOk()
            ->assertJsonPath('user.id', $admin->id);
    }

    public function test_wrong_admin_otp_does_not_create_session(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $this->wrongOtp($otp),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('otp');

        $this->assertGuest();
    }

    public function test_admin_otp_cannot_be_reused(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])->assertOk();

        $this->postJson('/api/logout')->assertOk();

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('otp');
    }

    public function test_expired_admin_otp_is_rejected(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        try {
            Carbon::setTestNow(now()->addMinutes(11));

            $this->postJson('/api/verify-login-otp', [
                'email' => $admin->email,
                'otp' => $otp,
            ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('otp');
        } finally {
            Carbon::setTestNow();
        }

        $this->assertGuest();
    }

    public function test_too_many_failed_admin_otp_attempts_invalidates_code(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        for ($attempt = 0; $attempt < 5; $attempt += 1) {
            $this->postJson('/api/verify-login-otp', [
                'email' => $admin->email,
                'otp' => $this->wrongOtp($otp),
            ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('otp');
        }

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('otp');

        $this->assertGuest();
    }

    public function test_incorrect_admin_password_returns_generic_validation_error(): void
    {
        $admin = $this->makeAdmin();

        $this->postJson('/api/login', [
            'email' => $admin->email,
            'password' => 'WrongPass123!',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        Notification::assertNothingSent();
        $this->assertGuest();
    }

    public function test_admin_otp_resend_limit_does_not_lock_other_clients(): void
    {
        $admin = $this->makeAdmin();

        for ($request = 0; $request < 5; $request += 1) {
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
                ->postJson('/api/login', [
                    'email' => $admin->email,
                    'password' => config('services.demo.admin_password'),
                ])
                ->assertOk()
                ->assertJsonPath('two_factor_required', true);
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
            ->postJson('/api/login', [
                'email' => $admin->email,
                'password' => config('services.demo.admin_password'),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.20'])
            ->postJson('/api/login', [
                'email' => $admin->email,
                'password' => config('services.demo.admin_password'),
            ])
            ->assertOk()
            ->assertJsonPath('two_factor_required', true);

        Notification::assertSentToTimes($admin, AdminLoginOtp::class, 6);
    }

    public function test_admin_otp_events_are_audited_without_recording_the_code(): void
    {
        $admin = $this->makeAdmin();
        $otp = $this->requestOtp($admin);

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $this->wrongOtp($otp),
        ])->assertUnprocessable();

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])->assertOk();

        foreach (['admin_otp_requested', 'admin_otp_failed', 'admin_otp_verified'] as $action) {
            $this->assertDatabaseHas('audit_logs', [
                'actor_id' => $admin->id,
                'action' => $action,
                'target_type' => 'user',
                'target_id' => $admin->id,
            ]);
        }

        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'admin_otp_verified',
            'meta' => json_encode(['email' => $admin->email, 'otp' => $otp]),
        ]);
    }

    private function makeAdmin(): User
    {
        return User::factory()->create([
            'email' => config('services.demo.admin_email'),
            'password' => Hash::make(config('services.demo.admin_password')),
            'role' => 'admin',
        ]);
    }

    public function test_admin_otp_resend_is_throttled_per_email(): void
    {
        $admin = $this->makeAdmin();

        for ($request = 0; $request < 5; $request += 1) {
            $this->postJson('/api/login', [
                'email' => $admin->email,
                'password' => config('services.demo.admin_password'),
            ])->assertOk()->assertJsonPath('two_factor_required', true);
        }

        $this->postJson('/api/login', [
            'email' => $admin->email,
            'password' => config('services.demo.admin_password'),
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        Notification::assertSentToTimes($admin, AdminLoginOtp::class, 5);
        $this->assertGuest();
    }

    public function test_new_otp_does_not_reset_failed_attempt_count(): void
    {
        $admin = $this->makeAdmin();
        $this->requestOtp($admin);

        for ($attempt = 0; $attempt < 4; $attempt += 1) {
            $this->postJson('/api/verify-login-otp', [
                'email' => $admin->email,
                'otp' => '000000',
            ])->assertUnprocessable()->assertJsonValidationErrors('otp');
        }

        $otp = $this->requestOtp($admin);

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $this->wrongOtp($otp),
        ])->assertUnprocessable()->assertJsonValidationErrors('otp');

        $this->postJson('/api/verify-login-otp', [
            'email' => $admin->email,
            'otp' => $otp,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('otp');

        $this->assertGuest();
    }

    private function wrongOtp(string $otp): string
    {
        return str_pad((string) (((int) $otp + 1) % 1000000), 6, '0', STR_PAD_LEFT);
    }

    private function requestOtp(User $admin): string
    {
        $this->postJson('/api/login', [
            'email' => $admin->email,
            'password' => config('services.demo.admin_password'),
        ])->assertOk()->assertJsonPath('two_factor_required', true);

        return Notification::sent($admin, AdminLoginOtp::class)->last()->otp;
    }
}
