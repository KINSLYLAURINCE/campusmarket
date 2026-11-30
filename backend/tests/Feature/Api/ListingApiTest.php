<?php

namespace Tests\Feature\Api;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class ListingApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_board_shows_active_listings_only(): void
    {
        $seller = User::factory()->create();
        $active = Listing::factory()->create(['user_id' => $seller->id, 'title' => 'Study lamp']);
        Listing::factory()->create(['user_id' => $seller->id, 'quantity' => 0, 'status' => 'sold', 'title' => 'Sold bike']);

        $response = $this->getJson('/api/listings');

        $response->assertOk()
            ->assertJsonPath('data.0.id', $active->id)
            ->assertJsonMissing(['title' => 'Sold bike']);
    }

    public function test_all_category_filter_is_case_insensitive(): void
    {
        $seller = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $seller->id, 'category' => 'Books']);

        $this->getJson('/api/listings?category=all')
            ->assertOk()
            ->assertJsonFragment(['id' => $listing->id]);
    }

    public function test_stock_is_required_when_pinning_a_notice(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/listings', [
            'title' => 'Desk lamp',
            'description' => 'A bright lamp for late revisions.',
            'price_xaf' => 5000,
            'category' => 'Furniture',
            'condition' => 'Good',
        ])->assertUnprocessable()->assertJsonValidationErrors('quantity');
    }

    public function test_owner_can_set_stock_and_see_sold_count(): void
    {
        $owner = User::factory()->create();

        $this->actingAs($owner)->postJson('/api/listings', [
            'title' => 'Lecture notes',
            'description' => 'Two clean copies of the same notes.',
            'price_xaf' => 4000,
            'category' => 'Books',
            'condition' => 'Good',
            'quantity' => 2,
        ])->assertCreated()
            ->assertJsonPath('data.quantity', 2)
            ->assertJsonPath('data.quantity_sold', 0)
            ->assertJsonPath('data.status', 'active');
    }

    public function test_pinning_with_zero_stock_marks_listing_sold(): void
    {
        $owner = User::factory()->create();

        $this->actingAs($owner)->postJson('/api/listings', [
            'title' => 'Reserved bicycle',
            'description' => 'Already promised to a classmates group.',
            'price_xaf' => 25000,
            'category' => 'Transport',
            'condition' => 'Good',
            'quantity' => 0,
        ])->assertCreated()
            ->assertJsonPath('data.quantity', 0)
            ->assertJsonPath('data.quantity_sold', 0)
            ->assertJsonPath('data.status', 'sold');
    }

    public function test_setting_stock_to_zero_marks_listing_sold(): void
    {
        $owner = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $owner->id, 'quantity' => 1]);

        $this->actingAs($owner)
            ->putJson("/api/listings/{$listing->public_id}", ['quantity' => 0])
            ->assertOk()
            ->assertJsonPath('data.quantity', 0)
            ->assertJsonPath('data.status', 'sold');

        $this->getJson('/api/listings')->assertJsonMissing(['id' => $listing->id]);
    }

    public function test_adding_stock_to_sold_listing_marks_it_active(): void
    {
        $owner = User::factory()->create();
        $listing = Listing::factory()->create([
            'user_id' => $owner->id,
            'quantity' => 0,
            'status' => 'sold',
        ]);

        $this->actingAs($owner)
            ->putJson("/api/listings/{$listing->public_id}", ['quantity' => 3])
            ->assertOk()
            ->assertJsonPath('data.quantity', 3)
            ->assertJsonPath('data.status', 'active');
    }

    public function test_guest_mine_filter_returns_no_private_notices(): void
    {
        $seller = User::factory()->create();
        Listing::factory()->create(['user_id' => $seller->id, 'title' => 'Private to owner']);

        $this->getJson('/api/listings?mine=1')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_guest_cannot_create_listing(): void
    {
        $this->postJson('/api/listings', [
            'title' => 'Stolen?',
            'description' => 'No auth',
            'price_xaf' => 1000,
            'category' => 'Books',
            'condition' => 'Good',
        ])->assertUnauthorized();
    }

    public function test_owner_can_list_active_and_sold_notices(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $active = Listing::factory()->create(['user_id' => $owner->id, 'title' => 'Active lamp']);
        $sold = Listing::factory()->create([
            'user_id' => $owner->id,
            'title' => 'Sold bike',
            'quantity' => 0,
            'status' => 'sold',
        ]);
        Listing::factory()->create(['user_id' => $other->id, 'title' => 'Another student notice']);

        $this->actingAs($owner)
            ->getJson('/api/listings?mine=1')
            ->assertOk()
            ->assertJsonFragment(['id' => $active->id])
            ->assertJsonFragment(['id' => $sold->id])
            ->assertJsonMissing(['title' => 'Another student notice']);
    }

    public function test_owner_can_update_but_other_member_cannot(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $owner->id]);

        $payload = ['title' => 'Updated title', 'price_xaf' => 2000];

        $this->actingAs($other)
            ->putJson("/api/listings/{$listing->public_id}", $payload)
            ->assertForbidden();

        $this->actingAs($owner)
            ->putJson("/api/listings/{$listing->public_id}", $payload)
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated title');
    }

    public function test_other_member_cannot_delete_listing(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $owner->id]);

        $this->actingAs($other)
            ->deleteJson("/api/listings/{$listing->public_id}")
            ->assertForbidden();

        $this->assertNotNull($listing->fresh());
    }

    public function test_member_cannot_report_own_listing(): void
    {
        $user = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $user->id]);

        $this->actingAs($user)
            ->postJson("/api/listings/{$listing->public_id}/report", [])
            ->assertForbidden();
    }

    public function test_report_is_counted_once(): void
    {
        $seller = User::factory()->create();
        $reporter = User::factory()->create();
        $listing = Listing::factory()->create(['user_id' => $seller->id]);

        $this->actingAs($reporter)->postJson("/api/listings/{$listing->public_id}/report", [])->assertOk();
        $this->actingAs($reporter)->postJson("/api/listings/{$listing->public_id}/report", [])->assertOk()->assertJsonPath('replayed', true);

        $this->assertSame(1, $listing->fresh()->reports_count);
    }

    public function test_signed_image_url_serves_private_image(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('listings/test.jpg', 'image-bytes');

        $listing = Listing::factory()->create(['image_path' => 'listings/test.jpg']);
        $url = URL::temporarySignedRoute('api.listings.image', now()->addMinute(), ['listing' => $listing->public_id]);

        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
    }
}
