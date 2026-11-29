<?php

namespace Tests\Feature\Admin;

use Illuminate\Support\Facades\Storage;

class AdminListingApiTest extends AdminTestCase
{
    public function test_admin_can_filter_reported_listings(): void
    {
        $admin = $this->admin();
        $seller = $this->member();
        $reporter = $this->member();
        $secondReporter = $this->member();
        $reported = $this->listing($seller, ['title' => 'Reported item']);
        $this->listing($seller, ['title' => 'Clean item']);
        $this->report($reporter, $reported);
        $this->report($secondReporter, $reported);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/listings?reported=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $reported->id)
            ->assertJsonPath('data.0.reports_count', 2);
    }

    public function test_admin_can_update_listing_status_and_audit_it(): void
    {
        $admin = $this->admin();
        $seller = $this->member();
        $listing = $this->listing($seller);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/listings/'.$listing->public_id.'/status', ['status' => 'hidden'])
            ->assertOk()
            ->assertJsonPath('data.status', 'hidden');

        $this->assertDatabaseHas('listings', ['id' => $listing->id, 'status' => 'hidden']);
        $this->assertAdminAudit('listing.status_updated');
    }

    public function test_admin_cannot_activate_a_sold_out_listing(): void
    {
        $admin = $this->admin();
        $seller = $this->member();
        $listing = $this->listing($seller, ['quantity' => 0, 'status' => 'sold']);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/listings/'.$listing->public_id.'/status', ['status' => 'active'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    public function test_admin_delete_soft_deletes_and_preserves_the_image(): void
    {
        Storage::fake('local');
        $admin = $this->admin();
        $seller = $this->member();
        $path = 'listings/kept.png';
        Storage::disk('local')->put($path, 'image');
        $listing = $this->listing($seller, ['image_path' => $path]);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/listings/'.$listing->public_id)
            ->assertOk();

        $this->assertSoftDeleted('listings', ['id' => $listing->id]);
        $this->assertTrue(Storage::disk('local')->exists($path));
        $this->assertAdminAudit('listing.deleted');
    }

    public function test_admin_can_restore_a_soft_deleted_listing(): void
    {
        $admin = $this->admin();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $listing->delete();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/listings/'.$listing->public_id.'/restore')
            ->assertOk()
            ->assertJsonPath('data.id', $listing->id);

        $this->assertDatabaseHas('listings', ['id' => $listing->id, 'deleted_at' => null]);
        $this->assertAdminAudit('listing.restored');
    }
}
