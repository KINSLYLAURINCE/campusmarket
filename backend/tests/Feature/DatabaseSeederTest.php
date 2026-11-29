<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use RuntimeException;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_missing_demo_data_without_overwriting_existing_state(): void
    {
        config([
            'services.demo.admin_email' => 'seeder-admin@example.com',
            'services.demo.admin_password' => 'SeederAdmin2026!Pass',
        ]);

        $this->seed();

        $admin = User::where('email', 'seeder-admin@example.com')->firstOrFail();

        $this->assertSame(1, User::where('email', 'seeder-admin@example.com')->count());
        $this->assertSame('Campus Admin', $admin->name);
        $this->assertSame('admin', $admin->role);
        $this->assertTrue($admin->is_verified);
        $this->assertTrue(Hash::check('SeederAdmin2026!Pass', $admin->password));

        $admin->wallet()->update(['balance_xaf' => 9876]);
        $listing = Listing::firstOrFail();
        $listing->update(['price_xaf' => 999, 'status' => 'sold']);
        $listing->delete();

        $this->seed();

        $this->assertSame(9876, $admin->wallet()->firstOrFail()->balance_xaf);
        $this->assertSame(999, Listing::withTrashed()->findOrFail($listing->id)->price_xaf);
        $this->assertTrue(Listing::withTrashed()->findOrFail($listing->id)->trashed());
        $this->assertSame(6, Listing::withTrashed()->count());
    }

    public function test_it_reuses_existing_admin_when_configured_email_changes(): void
    {
        config([
            'services.demo.admin_email' => 'new-seeder-admin@example.com',
            'services.demo.admin_password' => 'SeederAdmin2026!Pass',
        ]);

        $admin = User::factory()->create([
            'email' => 'old-seeder-admin@example.com',
            'role' => 'admin',
        ]);

        $this->seed();

        $this->assertSame(1, User::where('role', 'admin')->count());
        $this->assertSame('old-seeder-admin@example.com', $admin->fresh()->email);
    }

    public function test_it_rejects_a_weak_configured_admin_password(): void
    {
        config([
            'services.demo.admin_email' => 'seeder-admin@example.com',
            'services.demo.admin_password' => 'Admin123!',
        ]);

        $this->expectException(RuntimeException::class);

        $this->seed();
    }

    public function test_it_does_not_promote_an_existing_member_to_admin(): void
    {
        config([
            'services.demo.admin_email' => 'member@example.com',
            'services.demo.admin_password' => 'SeederAdmin2026!Pass',
        ]);

        User::factory()->create(['email' => 'member@example.com', 'role' => 'member']);

        $this->expectException(RuntimeException::class);

        $this->seed();
    }

    public function test_it_fails_when_admin_credentials_are_not_configured(): void
    {
        config([
            'services.demo.admin_email' => null,
            'services.demo.admin_password' => null,
        ]);

        $this->expectException(RuntimeException::class);

        $this->seed();
    }
}
