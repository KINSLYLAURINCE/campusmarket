<?php

namespace Tests\Feature\Admin;

use App\Models\Transaction;
use App\Models\Wallet;

class AdminOrderWalletApiTest extends AdminTestCase
{
    public function test_admin_can_list_and_show_any_order(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/orders?status=paid')
            ->assertOk()
            ->assertJsonPath('data.0.id', $order->id);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/orders/'.$order->public_id)
            ->assertOk()
            ->assertJsonPath('data.buyer_id', $buyer->id);
    }

    public function test_admin_can_cancel_a_pending_order(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing, ['status' => 'pending', 'paid_at' => null]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/orders/'.$order->public_id.'/cancel')
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertAdminAudit('order.cancelled');
    }

    public function test_admin_cannot_cancel_a_paid_order(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/orders/'.$order->public_id.'/cancel')
            ->assertUnprocessable()
            ->assertJsonValidationErrors('order');
    }

    public function test_admin_can_refund_a_paid_order_once(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing, ['idempotency_key' => 'refund-key-1']);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/orders/'.$order->public_id.'/refund', [
                'idempotency_key' => 'refund-key-1',
                'reason' => 'Buyer complaint',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'refunded')
            ->assertJsonPath('replayed', false);

        $this->assertDatabaseHas('orders', ['id' => $order->id, 'status' => 'refunded']);
        $this->assertDatabaseHas('wallets', ['user_id' => $buyer->id, 'balance_xaf' => $order->amount_xaf]);
        $this->assertDatabaseHas('wallets', ['user_id' => $seller->id, 'balance_xaf' => 0]);
        $this->assertDatabaseHas('transactions', ['reference' => 'refund:refund-key-1', 'user_id' => $buyer->id]);
        $this->assertDatabaseHas('transactions', ['reference' => 'refund-seller:refund-key-1', 'user_id' => $seller->id]);
        $this->assertAdminAudit('order.refunded');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/orders/'.$order->public_id.'/refund', [
                'idempotency_key' => 'refund-key-1',
                'reason' => 'Buyer complaint',
            ])
            ->assertOk()
            ->assertJsonPath('replayed', true);

        $this->assertSame(4, Transaction::where('order_id', $order->id)->count());
    }

    public function test_admin_cannot_refund_when_seller_balance_is_insufficient(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing, ['idempotency_key' => 'refund-key-2']);
        Wallet::where('user_id', $seller->id)->update(['balance_xaf' => 0]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/orders/'.$order->public_id.'/refund', [
                'idempotency_key' => 'refund-key-2',
                'reason' => 'Buyer complaint',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('order');
    }

    public function test_admin_can_view_wallets_and_transactions_without_editing_balances(): void
    {
        $admin = $this->admin();
        $buyer = $this->member();
        $seller = $this->member();
        $listing = $this->listing($seller);
        $order = $this->paidOrder($buyer, $seller, $listing);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/wallets')
            ->assertOk()
            ->assertJsonStructure(['data' => [['id', 'user_id', 'balance_xaf']]]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/wallets/'.$buyer->public_id)
            ->assertOk()
            ->assertJsonPath('data.user_id', $buyer->id);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/transactions?order_public_id='.$order->public_id)
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/wallets/'.$buyer->public_id, ['balance_xaf' => 999999])
            ->assertStatus(405);
    }
}
