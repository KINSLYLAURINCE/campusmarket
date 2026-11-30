<?php

namespace Tests\Feature\Api;

use App\Models\AuditLog;
use App\Models\Comment;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Report;
use App\Models\User;
use App\Models\Wallet;
use App\Policies\CommentPolicy;
use App\Policies\ReportPolicy;
use App\Policies\UserPolicy;
use App\Policies\WalletPolicy;
use App\Support\Audit;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        RateLimiter::for('api', static fn (Request $request): Limit => Limit::none());
    }

    public function test_general_api_limiter_throttles_legacy_and_v1_routes(): void
    {
        $bucket = 'hardening-throttle-'.Str::uuid()->toString();
        RateLimiter::for('api', static fn (Request $request): Limit => Limit::perMinute(2)->by($bucket));

        try {
            $this->getJson('/api/listings')->assertOk();
            $this->getJson('/api/listings')->assertOk();
            $this->getJson('/api/listings')->assertStatus(429);
            $this->getJson('/api/v1/listings')->assertStatus(429);
        } finally {
            RateLimiter::for('api', static fn (Request $request): Limit => Limit::none());
        }
    }

    public function test_api_routes_keep_stateful_sanctum_and_specialized_throttles(): void
    {
        $apiGroup = Route::getMiddlewareGroups()['api'];
        $this->assertContains('throttle:api', $apiGroup);
        $this->assertContains(EnsureFrontendRequestsAreStateful::class, $apiGroup);

        $routes = collect(Route::getRoutes())->keyBy(
            fn ($route) => $route->uri().':'.strtolower($route->methods()[0])
        );

        foreach (['api/listings:get', 'api/listings:post', 'api/admin/users:get', 'api/v1/listings:get'] as $key) {
            $this->assertContains('api', $routes->get($key)->gatherMiddleware());
        }

        $this->assertContains('throttle:uploads', $routes->get('api/listings:post')->gatherMiddleware());
        $this->assertContains('throttle:payments', $routes->get('api/wallet/topup:post')->gatherMiddleware());
        $this->assertContains('throttle:auth', $routes->get('api/login:post')->gatherMiddleware());
    }

    public function test_v1_aliases_mirror_legacy_routes_without_duplicate_names(): void
    {
        $names = collect(Route::getRoutes())->map(fn ($route) => $route->getName())->filter()->all();
        $this->assertSame(count($names), count(array_unique($names)));

        $this->assertTrue(Route::has('api.listings.image'));
        $this->assertTrue(Route::has('api.v1.listings.image'));

        $this->getJson('/api/session')->assertOk();
        $this->getJson('/api/v1/session')->assertOk();

        $member = User::factory()->create();
        $this->actingAs($member)->getJson('/api/user')->assertOk();
        $this->actingAs($member)->getJson('/api/v1/user')->assertOk();

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin, 'sanctum')->getJson('/api/admin/dashboard')->assertOk();
        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/dashboard')->assertOk();
    }

    public function test_signed_image_urls_work_on_both_prefixes_and_reject_tampering_and_expiry(): void
    {
        Storage::fake('local');
        Storage::disk('local')->put('listings/hardening.jpg', 'image-bytes');

        $listing = Listing::factory()->create(['image_path' => 'listings/hardening.jpg']);

        $legacy = URL::temporarySignedRoute('api.listings.image', now()->addMinutes(5), ['listing' => $listing->public_id]);
        $v1 = URL::temporarySignedRoute('api.v1.listings.image', now()->addMinutes(5), ['listing' => $listing->public_id]);

        $this->get($legacy)->assertOk();
        $this->get($v1)->assertOk();
        $this->get(str_replace('/api/', '/api/v1/', $legacy))->assertOk();
        $this->get(str_replace('/api/v1/', '/api/', $v1))->assertOk();

        $this->get($legacy.'&extra=1')->assertForbidden();
        $this->get(str_replace('signature=', 'signature=bad', $legacy))->assertForbidden();

        $expired = URL::temporarySignedRoute('api.listings.image', now()->subMinute(), ['listing' => $listing->public_id]);
        $this->get($expired)->assertForbidden();
    }

    public function test_listing_index_is_bounded_and_validates_per_page(): void
    {
        $seller = User::factory()->create();
        Listing::factory()->count(60)->for($seller)->create(['status' => 'active']);

        $this->getJson('/api/listings')->assertOk()->assertJsonCount(50, 'data');
        $this->getJson('/api/v1/listings')->assertOk()->assertJsonCount(50, 'data');
        $this->getJson('/api/listings?per_page=10')->assertOk()->assertJsonCount(10, 'data');

        foreach (['0', '51', 'nope'] as $perPage) {
            $this->getJson('/api/listings?per_page='.$perPage)
                ->assertUnprocessable()
                ->assertJsonValidationErrors('per_page');
        }
    }

    public function test_order_index_is_bounded_and_validates_per_page(): void
    {
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        $listing = Listing::factory()->for($seller)->create();

        foreach (range(1, 60) as $number) {
            Order::create([
                'listing_id' => $listing->id,
                'buyer_id' => $buyer->id,
                'seller_id' => $seller->id,
                'quantity' => 1,
                'amount_xaf' => 1000,
                'status' => 'pending',
                'idempotency_key' => 'bulk-'.$number,
            ]);
        }

        $this->actingAs($buyer)->getJson('/api/orders')->assertOk()->assertJsonCount(50, 'data');
        $this->actingAs($buyer)->getJson('/api/v1/orders?per_page=7')->assertOk()->assertJsonCount(7, 'data');

        foreach (['0', '51', 'nope'] as $perPage) {
            $this->actingAs($buyer)->getJson('/api/orders?per_page='.$perPage)
                ->assertUnprocessable()
                ->assertJsonValidationErrors('per_page');
        }
    }

    public function test_protected_attributes_are_rejected_and_not_mass_assignable(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $payload = [
            'title' => 'Study desk',
            'description' => 'A sturdy desk for revision.',
            'price_xaf' => 5000,
            'category' => 'Furniture',
            'condition' => 'Good',
            'quantity' => 1,
            'user_id' => $other->id,
            'role' => 'admin',
            'is_admin' => true,
        ];

        $this->actingAs($user)->postJson('/api/listings', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user_id', 'role', 'is_admin']);

        $created = $this->actingAs($user)->postJson('/api/v1/listings', array_diff_key($payload, [
            'user_id' => true,
            'role' => true,
            'is_admin' => true,
        ]))->assertCreated();

        $this->assertDatabaseHas('listings', [
            'id' => $created->json('data.id'),
            'user_id' => $user->id,
        ]);

        $escalated = User::create([
            'name' => 'Escalation Attempt',
            'email' => 'escalation@example.com',
            'password' => 'StrongPass123!',
            'role' => 'admin',
            'is_admin' => true,
        ]);

        $this->assertSame('member', $escalated->fresh()->role);
        $this->assertArrayNotHasKey('is_admin', $escalated->getAttributes());
    }

    public function test_negative_prices_are_rejected(): void
    {
        $user = User::factory()->create();
        $listing = Listing::factory()->for($user)->create(['price_xaf' => 5000]);
        $originalPrice = $listing->price_xaf;

        $payload = [
            'title' => 'Desk lamp',
            'description' => 'A bright lamp for late revisions.',
            'price_xaf' => -100,
            'category' => 'Furniture',
            'condition' => 'Good',
            'quantity' => 1,
        ];

        $this->actingAs($user)->postJson('/api/listings', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('price_xaf');

        $this->actingAs($user)->putJson("/api/v1/listings/{$listing->public_id}", ['price_xaf' => -1])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('price_xaf');

        $this->assertSame($originalPrice, $listing->fresh()->price_xaf);
    }

    public function test_uploads_reject_invalid_mime_and_oversized_files(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();

        $payload = [
            'title' => 'Lecture notes',
            'description' => 'Two clean copies of the same notes.',
            'price_xaf' => 4000,
            'category' => 'Books',
            'condition' => 'Good',
            'quantity' => 1,
        ];

        $this->actingAs($user)->postJson('/api/listings', array_merge($payload, [
            'image' => UploadedFile::fake()->create('notes.jpg', 10, 'text/plain'),
        ]))->assertUnprocessable()->assertJsonValidationErrors('image');

        $this->actingAs($user)->postJson('/api/v1/listings', array_merge($payload, [
            'image' => UploadedFile::fake()->create('large.jpg', 3000, 'image/jpeg'),
        ]))->assertUnprocessable()->assertJsonValidationErrors('image');

        $this->assertSame(0, Listing::count());
    }

    public function test_api_server_errors_are_generic_when_debug_is_disabled(): void
    {
        config(['app.debug' => false]);

        Route::middleware('api')->get('/api/__hardening_boom', static function (): never {
            throw new \RuntimeException('TOP_SECRET_EXCEPTION_DETAIL');
        });

        $response = $this->getJson('/api/__hardening_boom')
            ->assertStatus(500)
            ->assertExactJson(['message' => 'Server Error']);

        $response->assertDontSee('TOP_SECRET_EXCEPTION_DETAIL')
            ->assertDontSee('RuntimeException')
            ->assertDontSee('trace');

        $this->assertArrayNotHasKey('exception', $response->json());
        $this->assertArrayNotHasKey('trace', $response->json());
    }

    public function test_audit_logs_redact_pii_and_keep_admin_email_traceability(): void
    {
        $member = User::factory()->create();
        $admin = User::factory()->admin()->create();

        $this->withServerVariables([
            'REMOTE_ADDR' => '203.0.113.77',
            'HTTP_USER_AGENT' => 'HardeningAgent/1.0 (secret-agent-token)',
        ]);

        Audit::log('security.test', 'User', $member->id, [
            'password' => 'super-secret-password',
            'otp' => '123456',
            'token' => 'abc123',
            'email' => $member->email,
            'note' => 'otp=654321 password=hunter2',
            'nested' => ['otp' => '999999', 'safe' => 'ok'],
        ], $member);

        $log = AuditLog::where('action', 'security.test')->firstOrFail();

        $this->assertNotSame('203.0.113.77', $log->ip);
        $this->assertSame(32, strlen((string) $log->ip));
        $this->assertNotSame('HardeningAgent/1.0 (secret-agent-token)', $log->user_agent);
        $this->assertSame(64, strlen((string) $log->user_agent));

        $meta = $log->meta;
        $this->assertArrayNotHasKey('password', $meta);
        $this->assertArrayNotHasKey('otp', $meta);
        $this->assertArrayNotHasKey('token', $meta);
        $this->assertArrayNotHasKey('email', $meta);
        $this->assertArrayNotHasKey('otp', $meta['nested']);
        $this->assertSame('ok', $meta['nested']['safe']);
        $this->assertStringNotContainsString('654321', $meta['note']);
        $this->assertStringNotContainsString('hunter2', $meta['note']);

        Audit::log('admin_otp_verified', 'User', $admin->id, ['email' => $admin->email], $admin);
        $adminLog = AuditLog::where('action', 'admin_otp_verified')->firstOrFail();
        $this->assertSame($admin->email, $adminLog->meta['email']);

        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/audit-logs')
            ->assertOk()
            ->assertDontSee('203.0.113.77')
            ->assertDontSee('HardeningAgent/1.0');
    }

    public function test_cross_user_authorization_and_new_policies_are_enforced(): void
    {
        $owner = User::factory()->create();
        $outsider = User::factory()->create();
        $buyer = User::factory()->create();
        $seller = User::factory()->create();
        $admin = User::factory()->admin()->create();

        $listing = Listing::factory()->for($owner)->create();
        $order = Order::create([
            'listing_id' => $listing->id,
            'buyer_id' => $buyer->id,
            'seller_id' => $seller->id,
            'quantity' => 1,
            'amount_xaf' => 5000,
            'status' => 'pending',
            'idempotency_key' => 'cross-user-'.Str::uuid()->toString(),
        ]);

        $this->actingAs($outsider)->putJson("/api/listings/{$listing->public_id}", ['title' => 'Stolen'])->assertForbidden();
        $this->actingAs($outsider)->deleteJson("/api/v1/listings/{$listing->public_id}")->assertForbidden();
        $this->actingAs($outsider)->getJson("/api/orders/{$order->public_id}")->assertForbidden();
        $this->actingAs($outsider)->postJson("/api/orders/{$order->public_id}/pay", [
            'idempotency_key' => 'cross-user-pay',
        ])->assertForbidden();
        $this->actingAs($outsider)->getJson('/api/admin/dashboard')->assertForbidden();

        $this->assertTrue(Gate::forUser($admin)->allows('access-admin'));
        $this->assertFalse(Gate::forUser($outsider)->allows('access-admin'));
        $this->assertFalse(Gate::forUser($outsider)->allows('view', $order));
        $this->assertFalse(Gate::forUser($outsider)->allows('update', $listing));
        $this->assertTrue(Gate::forUser($outsider)->allows('view', $outsider->wallet));
        $this->assertFalse(Gate::forUser($outsider)->allows('view', $owner->wallet));
        $this->assertFalse(Gate::forUser($outsider)->allows('viewAny', Report::class));
        $this->assertFalse(Gate::forUser($outsider)->allows('update', new Comment(['user_id' => $owner->id])));

        $this->assertInstanceOf(UserPolicy::class, Gate::getPolicyFor(User::class));
        $this->assertInstanceOf(ReportPolicy::class, Gate::getPolicyFor(Report::class));
        $this->assertInstanceOf(CommentPolicy::class, Gate::getPolicyFor(Comment::class));
        $this->assertInstanceOf(WalletPolicy::class, Gate::getPolicyFor(Wallet::class));
    }
}
