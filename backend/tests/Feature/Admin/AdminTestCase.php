<?php

namespace Tests\Feature\Admin;

use App\Models\Comment;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Report;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Wallet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

abstract class AdminTestCase extends TestCase
{
    use RefreshDatabase;

    protected function admin(array $attributes = []): User
    {
        return User::factory()->admin()->create($attributes);
    }

    protected function member(array $attributes = []): User
    {
        return User::factory()->create($attributes);
    }

    protected function listing(User $seller, array $attributes = []): Listing
    {
        return Listing::factory()->for($seller)->create($attributes);
    }

    protected function report(User $reporter, Listing $listing, array $attributes = []): Report
    {
        return Report::create(array_merge([
            'reporter_id' => $reporter->id,
            'listing_id' => $listing->id,
            'reason' => 'Looks suspicious',
            'status' => 'open',
        ], $attributes));
    }

    protected function comment(User $author, Listing $listing, array $attributes = []): Comment
    {
        return Comment::create(array_merge([
            'user_id' => $author->id,
            'listing_id' => $listing->id,
            'body' => 'Is this still available?',
        ], $attributes));
    }

    protected function paidOrder(User $buyer, User $seller, Listing $listing, array $attributes = []): Order
    {
        $quantity = (int) ($attributes['quantity'] ?? 1);
        $amount = (int) ($attributes['amount_xaf'] ?? ($listing->price_xaf * $quantity));
        $key = (string) ($attributes['idempotency_key'] ?? Str::uuid());

        $buyerWallet = Wallet::firstOrCreate(['user_id' => $buyer->id], ['balance_xaf' => 0]);
        $sellerWallet = Wallet::firstOrCreate(['user_id' => $seller->id], ['balance_xaf' => 0]);
        $buyerWallet->forceFill(['balance_xaf' => max(0, $buyerWallet->balance_xaf - $amount)])->save();
        $sellerWallet->forceFill(['balance_xaf' => $sellerWallet->balance_xaf + $amount])->save();

        $order = Order::create(array_merge([
            'listing_id' => $listing->id,
            'buyer_id' => $buyer->id,
            'seller_id' => $seller->id,
            'quantity' => $quantity,
            'amount_xaf' => $amount,
            'status' => 'paid',
            'paid_at' => now(),
            'idempotency_key' => $key,
        ], $attributes));

        Transaction::create([
            'user_id' => $buyer->id,
            'order_id' => $order->id,
            'type' => 'payment',
            'amount_xaf' => -$amount,
            'balance_after_xaf' => $buyerWallet->balance_xaf,
            'reference' => 'payment:'.$key,
        ]);

        Transaction::create([
            'user_id' => $seller->id,
            'order_id' => $order->id,
            'type' => 'sale',
            'amount_xaf' => $amount,
            'balance_after_xaf' => $sellerWallet->balance_xaf,
            'reference' => 'sale:'.$key,
        ]);

        return $order;
    }

    protected function assertAdminAudit(string $action): void
    {
        $this->assertDatabaseHas('audit_logs', ['action' => $action]);
    }
}
