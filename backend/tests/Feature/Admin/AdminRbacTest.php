<?php

namespace Tests\Feature\Admin;

class AdminRbacTest extends AdminTestCase
{
    public function test_guest_cannot_access_admin_endpoints(): void
    {
        foreach ([
            '/api/admin/dashboard',
            '/api/admin/users',
            '/api/admin/listings',
            '/api/admin/reports',
            '/api/admin/comments',
            '/api/admin/orders',
            '/api/admin/wallets',
            '/api/admin/transactions',
            '/api/admin/audit-logs',
        ] as $uri) {
            $this->getJson($uri)->assertUnauthorized();
        }
    }

    public function test_member_cannot_access_admin_endpoints(): void
    {
        $member = $this->member();
        $this->actingAs($member, 'sanctum');

        foreach ([
            '/api/admin/dashboard',
            '/api/admin/users',
            '/api/admin/listings',
            '/api/admin/reports',
            '/api/admin/comments',
            '/api/admin/orders',
            '/api/admin/wallets',
            '/api/admin/transactions',
            '/api/admin/audit-logs',
        ] as $uri) {
            $this->getJson($uri)->assertForbidden();
        }
    }

    public function test_suspended_user_is_blocked_from_the_api(): void
    {
        $member = $this->member();
        $member->forceFill(['suspended_at' => now()])->save();
        $this->actingAs($member, 'sanctum');

        $this->getJson('/api/user')->assertForbidden();
        $this->getJson('/api/admin/dashboard')->assertForbidden();
    }

    public function test_admin_can_view_platform_metrics(): void
    {
        $admin = $this->admin();
        $seller = $this->member();
        $buyer = $this->member();
        $listing = $this->listing($seller);
        $this->report($buyer, $listing);
        $this->paidOrder($buyer, $seller, $listing);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('users', 3)
            ->assertJsonPath('listings', 1)
            ->assertJsonPath('orders', 1)
            ->assertJsonPath('reports', 1)
            ->assertJsonPath('pending_reports', 1)
            ->assertJsonStructure([
                'users',
                'listings',
                'orders',
                'reports',
                'pending_reports',
                'open_reports',
                'total_balance_xaf',
                'recent_audit_logs' => ['data'],
            ]);
    }
}
