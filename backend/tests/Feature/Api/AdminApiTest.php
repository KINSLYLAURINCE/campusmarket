<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_member_cannot_use_admin_routes(): void
    {
        $member = User::factory()->create();

        $this->actingAs($member)->getJson('/api/admin/listings')->assertForbidden();
        $this->actingAs($member)->getJson('/api/admin/audit-logs')->assertForbidden();
    }

    public function test_admin_can_list_and_moderate_listings(): void
    {
        $admin = User::factory()->admin()->create();
        $seller = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $seller->id]);

        $this->actingAs($admin)->getJson('/api/admin/listings')
            ->assertOk()
            ->assertJsonPath('data.0.id', $listing->id);

        $this->actingAs($admin)->deleteJson("/api/admin/listings/{$listing->public_id}")->assertOk();

        $this->assertSoftDeleted('listings', ['id' => $listing->id]);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'listing.deleted',
            'actor_id' => $admin->id,
            'target_id' => $listing->id,
        ]);
    }

    public function test_admin_audit_logs_are_available(): void
    {
        $admin = User::factory()->admin()->create();

        AuditLog::create([
            'actor_id' => $admin->id,
            'action' => 'test.action',
            'target_type' => 'Listing',
            'target_id' => 1,
        ]);

        $this->actingAs($admin)->getJson('/api/admin/audit-logs')
            ->assertOk()
            ->assertJsonPath('data.0.action', 'test.action');
    }
}
