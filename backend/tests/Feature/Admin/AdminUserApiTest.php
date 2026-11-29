<?php

namespace Tests\Feature\Admin;

use App\Support\AdminGuard;
use Illuminate\Validation\ValidationException;

class AdminUserApiTest extends AdminTestCase
{
    public function test_admin_can_list_users_with_filters_and_masked_phone(): void
    {
        $admin = $this->admin();
        $member = $this->member(['name' => 'Jane Doe', 'is_verified' => true]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/users?search=Jane&role=member&verified=1')
            ->assertOk()
            ->assertJsonPath('data.0.id', $member->id)
            ->assertJsonPath('data.0.phone_masked', '237•••••••••')
            ->assertJsonMissingPath('data.0.phone');
    }

    public function test_admin_cannot_change_own_role(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$admin->public_id.'/role', ['role' => 'member'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
    }

    public function test_admin_cannot_demote_the_last_admin(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$admin->public_id.'/role', ['role' => 'member'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
    }

    public function test_admin_can_promote_a_member_and_audit_the_change(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/role', ['role' => 'admin'])
            ->assertOk()
            ->assertJsonPath('data.role', 'admin');

        $this->assertDatabaseHas('users', ['id' => $member->id, 'role' => 'admin']);
        $this->assertAdminAudit('user.role_updated');
    }

    public function test_admin_can_update_user_verification(): void
    {
        $admin = $this->admin();
        $member = $this->member(['is_verified' => true]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/verification', ['is_verified' => false])
            ->assertOk()
            ->assertJsonPath('data.is_verified', false);

        $this->assertDatabaseHas('users', ['id' => $member->id, 'is_verified' => false]);
        $this->assertAdminAudit('user.verification_updated');
    }

    public function test_admin_can_suspend_and_unsuspend_a_member(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users/'.$member->public_id.'/suspend', ['reason' => 'Fraud investigation'])
            ->assertOk()
            ->assertJsonPath('data.suspended', true);

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'user.suspended',
        ]);

        $member->refresh();
        $this->actingAs($member, 'sanctum')
            ->getJson('/api/user')
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users/'.$member->public_id.'/unsuspend')
            ->assertOk()
            ->assertJsonPath('data.suspended', false);

        $this->assertAdminAudit('user.unsuspended');
    }

    public function test_final_active_admin_cannot_be_suspended(): void
    {
        $admin = $this->admin();

        try {
            AdminGuard::ensureNotLastActiveAdmin($admin);
            $this->fail('The final active administrator was not protected.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('user', $exception->errors());
        }
    }

    public function test_admin_cannot_suspend_self(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users/'.$admin->public_id.'/suspend', ['reason' => 'No'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user');
    }
}
