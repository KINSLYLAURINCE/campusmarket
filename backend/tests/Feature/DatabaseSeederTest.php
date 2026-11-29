<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class DatabaseSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_the_same_admin_once_and_remains_idempotent(): void
    {
        $this->seed();
        $this->seed();

        $admin = User::where('email', 'admin@campusmarket.test')->firstOrFail();

        $this->assertSame(1, User::where('email', 'admin@campusmarket.test')->count());
        $this->assertSame('Campus Admin', $admin->name);
        $this->assertSame('admin', $admin->role);
        $this->assertTrue($admin->is_verified);
        $this->assertTrue(Hash::check(env('DEMO_ADMIN_PASSWORD', 'Admin123!'), $admin->password));
        $this->assertSame(6, Listing::count());
    }
}
