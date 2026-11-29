<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WalletApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_top_up_is_idempotent_by_reference(): void
    {
        $user = User::factory()->create();
        $payload = ['amount_xaf' => 10000, 'idempotency_key' => 'topup-001'];

        $this->actingAs($user)->postJson('/api/wallet/topup', $payload)->assertOk();
        $this->actingAs($user)->postJson('/api/wallet/topup', $payload)
            ->assertOk()
            ->assertJsonPath('replayed', true);

        $this->assertSame(10000, $user->wallet->fresh()->balance_xaf);
        $this->assertSame(1, Transaction::where('reference', 'topup:topup-001')->count());
        $this->assertDatabaseHas('audit_logs', ['action' => 'wallet.topup', 'actor_id' => $user->id]);
    }

    public function test_top_up_rejects_idempotency_key_used_by_another_user(): void
    {
        $first = User::factory()->create();
        $second = User::factory()->create();
        $payload = ['amount_xaf' => 10000, 'idempotency_key' => 'topup-shared'];

        $this->actingAs($first)->postJson('/api/wallet/topup', $payload)->assertOk();
        $this->actingAs($second)->postJson('/api/wallet/topup', $payload)->assertUnprocessable();

        $this->assertSame(0, $second->wallet->fresh()->balance_xaf);
        $this->assertSame(1, Transaction::where('reference', 'topup:topup-shared')->count());
    }

    public function test_top_up_can_reuse_payment_idempotency_key(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        Wallet::where('user_id', $buyer->id)->update(['balance_xaf' => 50000]);
        $listing = Listing::factory()->create(['user_id' => $seller->id, 'price_xaf' => 12000]);

        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-shared-key',
        ])->assertCreated()->json('data');

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'shared-key',
        ])->assertOk();

        $this->actingAs($buyer)->postJson('/api/wallet/topup', [
            'amount_xaf' => 10000,
            'idempotency_key' => 'shared-key',
        ])->assertOk()->assertJsonPath('replayed', false);

        $this->assertSame(48000, $buyer->wallet->fresh()->balance_xaf);
        $this->assertSame(1, Transaction::where('reference', 'payment:shared-key')->count());
        $this->assertSame(1, Transaction::where('reference', 'topup:shared-key')->count());
    }

    public function test_top_up_rejects_idempotency_key_reused_with_another_amount(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/wallet/topup', [
            'amount_xaf' => 10000,
            'idempotency_key' => 'topup-amount',
        ])->assertOk();

        $this->actingAs($user)->postJson('/api/wallet/topup', [
            'amount_xaf' => 20000,
            'idempotency_key' => 'topup-amount',
        ])->assertUnprocessable();

        $this->assertSame(10000, $user->wallet->fresh()->balance_xaf);
        $this->assertSame(1, Transaction::where('reference', 'topup:topup-amount')->count());
    }

    public function test_top_up_rejects_small_amount(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/wallet/topup', [
            'amount_xaf' => 100,
            'idempotency_key' => 'topup-small',
        ])->assertUnprocessable()->assertJsonValidationErrors('amount_xaf');
    }

    public function test_wallet_requires_authentication(): void
    {
        $this->getJson('/api/wallet')->assertUnauthorized();
    }

    public function test_payment_is_idempotent_and_credits_seller(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        Wallet::where('user_id', $buyer->id)->update(['balance_xaf' => 50000]);

        $listing = Listing::factory()->create(['user_id' => $seller->id, 'price_xaf' => 12000]);

        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-001',
        ])->assertCreated()->json('data');

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-001',
        ])->assertOk();

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-001',
        ])->assertOk()->assertJsonPath('replayed', true);

        $this->assertSame(38000, $buyer->wallet->fresh()->balance_xaf);
        $this->assertSame(12000, $seller->wallet->fresh()->balance_xaf);
        $this->assertSame('paid', Order::find($order['id'])->status);
        $this->assertSame('sold', $listing->fresh()->status);
        $this->assertSame(0, $listing->fresh()->quantity);
        $this->assertSame(1, $listing->fresh()->quantity_sold);
        $this->assertSame(1, Transaction::where('reference', 'payment:pay-001')->count());
        $this->assertDatabaseHas('audit_logs', ['action' => 'order.paid', 'target_id' => $order['id']]);
    }

    public function test_order_replay_requires_matching_request_fingerprint(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        $listing = Listing::factory()->create([
            'user_id' => $seller->id,
            'quantity' => 3,
        ]);
        $otherListing = Listing::factory()->create([
            'user_id' => $seller->id,
            'quantity' => 3,
        ]);

        $first = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 2,
            'idempotency_key' => 'order-fingerprint',
        ])->assertCreated()->json('data');

        $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 2,
            'idempotency_key' => 'order-fingerprint',
        ])->assertOk()
            ->assertJsonPath('replayed', true)
            ->assertJsonPath('data.id', $first['id']);

        $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $otherListing->public_id,
            'quantity' => 2,
            'idempotency_key' => 'order-fingerprint',
        ])->assertStatus(422);

        $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 3,
            'idempotency_key' => 'order-fingerprint',
        ])->assertStatus(422);

        $this->assertSame(1, Order::count());
    }

    public function test_seller_cannot_replay_a_payment_they_cannot_authorize(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        Wallet::where('user_id', $buyer->id)->update(['balance_xaf' => 50000]);

        $listing = Listing::factory()->create([
            'user_id' => $seller->id,
            'price_xaf' => 12000,
            'quantity' => 1,
        ]);
        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-pay-auth',
        ])->assertCreated()->json('data');

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-auth',
        ])->assertOk();

        $this->actingAs($seller)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-auth',
        ])->assertForbidden();

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-auth',
        ])->assertOk()->assertJsonPath('replayed', true);
    }

    public function test_order_amount_uses_quantity_and_payment_updates_stock(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        Wallet::where('user_id', $buyer->id)->update(['balance_xaf' => 20000]);

        $listing = Listing::factory()->create([
            'user_id' => $seller->id,
            'price_xaf' => 4000,
            'quantity' => 3,
        ]);

        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 2,
            'idempotency_key' => 'order-qty-001',
        ])->assertCreated()
            ->assertJsonPath('data.quantity', 2)
            ->assertJsonPath('data.unit_price_xaf', 4000)
            ->assertJsonPath('data.amount_xaf', 8000)
            ->json('data');

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-qty-001',
        ])->assertOk();

        $this->assertSame(12000, $buyer->wallet->fresh()->balance_xaf);
        $this->assertSame(8000, $seller->wallet->fresh()->balance_xaf);
        $this->assertSame(1, $listing->fresh()->quantity);
        $this->assertSame(2, $listing->fresh()->quantity_sold);
        $this->assertSame('active', $listing->fresh()->status);
    }

    public function test_order_cannot_exceed_available_stock(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();

        $listing = Listing::factory()->create([
            'user_id' => $seller->id,
            'quantity' => 1,
        ]);

        $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 2,
            'idempotency_key' => 'order-too-many',
        ])->assertStatus(422);

        $this->assertSame(0, Order::count());
        $this->assertSame(1, $listing->fresh()->quantity);
    }

    public function test_payment_rechecks_stock_after_order_was_created(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        Wallet::where('user_id', $buyer->id)->update(['balance_xaf' => 50000]);

        $listing = Listing::factory()->create([
            'user_id' => $seller->id,
            'quantity' => 1,
        ]);

        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-stock-check',
        ])->assertCreated()->json('data');

        $listing->update(['quantity' => 0, 'status' => 'sold']);

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-stock-check',
        ])->assertStatus(422);

        $this->assertSame('pending', Order::find($order['id'])->status);
        $this->assertSame(0, $listing->fresh()->quantity);
        $this->assertSame(50000, $buyer->wallet->fresh()->balance_xaf);
    }

    public function test_payment_fails_when_balance_is_too_low(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();

        $listing = Listing::factory()->create(['user_id' => $seller->id, 'price_xaf' => 5000]);

        $order = $this->actingAs($buyer)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-low',
        ])->assertCreated()->json('data');

        $this->actingAs($buyer)->postJson("/api/orders/{$order['public_id']}/pay", [
            'idempotency_key' => 'pay-low',
        ])->assertStatus(422);

        $this->assertSame('pending', Order::find($order['id'])->status);
        $this->assertSame(0, AuditLog::where('action', 'order.paid')->count());
    }

    public function test_member_cannot_buy_own_listing(): void
    {
        $user = User::factory()->create();
        Wallet::where('user_id', $user->id)->update(['balance_xaf' => 50000]);

        $listing = Listing::factory()->create(['user_id' => $user->id]);

        $this->actingAs($user)->postJson('/api/orders', [
            'listing_public_id' => $listing->public_id,
            'quantity' => 1,
            'idempotency_key' => 'order-own',
        ])->assertStatus(422);
    }

    public function test_member_cannot_view_another_members_order(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        $outsider = User::factory()->create();

        $listing = Listing::factory()->create(['user_id' => $seller->id]);
        $order = Order::create([
            'listing_id' => $listing->id,
            'buyer_id' => $buyer->id,
            'seller_id' => $seller->id,
            'amount_xaf' => $listing->price_xaf,
            'idempotency_key' => 'order-idor',
        ]);

        $this->actingAs($outsider)->getJson("/api/orders/{$order->public_id}")->assertForbidden();
        $this->actingAs($buyer)->getJson("/api/orders/{$order->public_id}")->assertOk();
    }
}
