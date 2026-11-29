<?php

namespace Tests\Feature\Admin;

class AdminReportCommentApiTest extends AdminTestCase
{
    public function test_admin_can_resolve_a_report_with_a_note(): void
    {
        $admin = $this->admin();
        $reporter = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $report = $this->report($reporter, $listing);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/reports/'.$report->public_id.'/resolve', [
                'resolution' => 'resolved',
                'resolution_note' => 'Seller warned',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'resolved')
            ->assertJsonPath('data.resolution_note', 'Seller warned');

        $this->assertDatabaseHas('reports', [
            'id' => $report->id,
            'status' => 'resolved',
            'resolved_by' => $admin->id,
        ]);
        $this->assertAdminAudit('report.resolved');
    }

    public function test_admin_can_reopen_a_resolved_report(): void
    {
        $admin = $this->admin();
        $reporter = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $report = $this->report($reporter, $listing, ['status' => 'resolved', 'resolved_by' => $admin->id, 'resolved_at' => now()]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/reports/'.$report->public_id.'/reopen')
            ->assertOk()
            ->assertJsonPath('data.status', 'open');

        $this->assertDatabaseHas('reports', [
            'id' => $report->id,
            'status' => 'open',
            'resolved_by' => null,
            'resolved_at' => null,
        ]);
        $this->assertAdminAudit('report.reopened');
    }

    public function test_admin_can_delete_a_comment_and_audit_it(): void
    {
        $admin = $this->admin();
        $author = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $comment = $this->comment($author, $listing);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/admin/comments/'.$comment->public_id)
            ->assertOk();

        $this->assertDatabaseMissing('comments', ['id' => $comment->id]);
        $this->assertAdminAudit('comment.deleted');
    }
}
