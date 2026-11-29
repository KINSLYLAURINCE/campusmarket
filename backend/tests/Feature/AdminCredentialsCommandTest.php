<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminCredentialsCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.demo.admin_email' => 'new-admin@example.com',
            'services.demo.admin_password' => 'NewAdminPass123!',
        ]);
    }

    public function test_command_updates_admin_email_and_password_without_duplicating_admin(): void
    {
        $admin = User::factory()->create([
            'email' => 'old-admin@example.com',
            'password' => Hash::make('OldAdminPass123!'),
            'role' => 'admin',
        ]);

        $this->artisan('admin:credentials')->assertSuccessful();

        $fresh = $admin->fresh();

        $this->assertSame('new-admin@example.com', $fresh->email);
        $this->assertSame('admin', $fresh->role);
        $this->assertTrue(Hash::check('NewAdminPass123!', $fresh->password));
        $this->assertSame(1, User::where('role', 'admin')->count());
        $this->assertDatabaseMissing('users', ['email' => 'old-admin@example.com']);
    }

    public function test_command_can_be_run_repeatedly(): void
    {
        $admin = User::factory()->create([
            'email' => 'new-admin@example.com',
            'password' => Hash::make('OldAdminPass123!'),
            'role' => 'admin',
        ]);

        $this->artisan('admin:credentials')->assertSuccessful();
        $this->artisan('admin:credentials')->assertSuccessful();

        $this->assertSame(1, User::where('role', 'admin')->count());
        $this->assertSame(1, User::where('email', 'new-admin@example.com')->count());
        $this->assertTrue(Hash::check('NewAdminPass123!', $admin->fresh()->password));
    }

    public function test_command_rejects_known_default_or_weak_admin_password(): void
    {
        config(['services.demo.admin_password' => 'Admin123!']);

        User::factory()->create([
            'email' => 'old-admin@example.com',
            'password' => Hash::make('OldAdminPass123!'),
            'role' => 'admin',
        ]);

        $this->artisan('admin:credentials')->assertFailed();

        $this->assertSame('old-admin@example.com', User::where('role', 'admin')->firstOrFail()->email);
    }

    public function test_command_fails_when_target_email_belongs_to_another_account(): void
    {
        User::factory()->create(['email' => 'old-admin@example.com', 'role' => 'admin']);
        User::factory()->create(['email' => 'new-admin@example.com', 'role' => 'member']);

        $this->artisan('admin:credentials')->assertFailed();

        $this->assertSame('admin', User::where('email', 'old-admin@example.com')->firstOrFail()->role);
        $this->assertSame('member', User::where('email', 'new-admin@example.com')->firstOrFail()->role);
    }
}
