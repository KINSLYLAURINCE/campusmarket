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

    public function test_it_seeds_missing_demo_data_without_overwriting_existing_state(): void
    {
        config(['services.demo.admin_password' => 'SeederAdminPass123!']);

        $this->seed();

        $admin = User::where('email', 'admin@campusmarket.test')->firstOrFail();

        $this->assertSame(1, User::where('email', 'admin@campusmarket.test')->count());
        $this->assertSame('Campus Admin', $admin->name);
        $this->assertSame('admin', $admin->role);
        $this->assertTrue($admin->is_verified);
        $this->assertTrue(Hash::check('SeederAdminPass123!', $admin->password));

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
}
