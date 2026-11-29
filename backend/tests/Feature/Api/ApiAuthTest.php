<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApiAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_registration_creates_account_and_wallet(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'New Student',
            'email' => 'new@example.com',
            'phone' => '+237670123456',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ]);

        $response->assertCreated()->assertJsonPath('user.role', 'member');
        $this->assertAuthenticated();
        $this->assertDatabaseHas('wallets', ['user_id' => auth()->id(), 'balance_xaf' => 0]);
    }

    public function test_registration_rejects_weak_password(): void
    {
        $this->postJson('/api/register', [
            'name' => 'New Student',
            'email' => 'weak@example.com',
            'phone' => '+237670123456',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertUnprocessable()->assertJsonValidationErrors('password');
    }

    public function test_login_and_session_return_user_and_wallet(): void
    {
        $user = User::factory()->create([
            'email' => 'member@example.com',
            'password' => bcrypt('StrongPass123!'),
        ]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'StrongPass123!',
        ])->assertOk()->assertJsonPath('user.id', $user->id);

        $this->getJson('/api/session')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('wallet.balance_xaf', 0);
    }

    public function test_session_keeps_browser_session_authenticated_for_wallet(): void
    {
        $user = User::factory()->create([
            'email' => 'member@example.com',
            'password' => bcrypt('StrongPass123!'),
        ]);

        $this->withHeaders(['Referer' => 'http://localhost:5173/']);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'StrongPass123!',
        ])->assertOk();

        $this->getJson('/api/session')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id);

        $this->getJson('/api/wallet')
            ->assertOk()
            ->assertJsonPath('data.balance_xaf', 0);
    }

    public function test_guest_session_is_null(): void
    {
        $this->getJson('/api/session')
            ->assertOk()
            ->assertExactJson(['user' => null, 'wallet' => null]);
    }

    public function test_logout_clears_session(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/logout')->assertOk();
        $this->assertGuest();
    }
}
