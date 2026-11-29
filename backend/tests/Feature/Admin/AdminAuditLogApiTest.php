<?php

namespace Tests\Feature\Admin;

use App\Models\AuditLog;
use LogicException;

class AdminAuditLogApiTest extends AdminTestCase
{
    public function test_admin_can_filter_and_show_audit_logs(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/verification', ['is_verified' => false])
            ->assertOk();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/audit-logs?action=user.verification_updated')
            ->assertOk()
            ->assertJsonPath('data.0.action', 'user.verification_updated');

        $log = AuditLog::firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/audit-logs/'.$log->public_id)
            ->assertOk()
            ->assertJsonPath('data.id', $log->id);
    }

    public function test_audit_logs_have_no_mutation_routes(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/verification', ['is_verified' => false])
            ->assertOk();

        $log = AuditLog::firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/audit-logs/'.$log->public_id, ['action' => 'changed'])
            ->assertStatus(405);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/audit-logs/'.$log->public_id)
            ->assertStatus(405);
    }

    public function test_audit_logs_cannot_be_updated_through_the_model(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/verification', ['is_verified' => false])
            ->assertOk();

        $log = AuditLog::firstOrFail();

        $this->expectException(LogicException::class);

        $log->update(['action' => 'changed']);
    }

    public function test_audit_logs_cannot_be_deleted_through_the_model(): void
    {
        $admin = $this->admin();
        $member = $this->member();

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/users/'.$member->public_id.'/verification', ['is_verified' => false])
            ->assertOk();

        $log = AuditLog::firstOrFail();

        $this->expectException(LogicException::class);

        $log->delete();
    }
}
