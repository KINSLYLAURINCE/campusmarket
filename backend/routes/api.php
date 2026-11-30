<?php

use App\Http\Controllers\Api\Admin\AdminAuditLogController;
use App\Http\Controllers\Api\Admin\AdminCommentController;
use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\AdminListingController;
use App\Http\Controllers\Api\Admin\AdminOrderController;
use App\Http\Controllers\Api\Admin\AdminReportController;
use App\Http\Controllers\Api\Admin\AdminTransactionController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\Admin\AdminWalletController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ListingController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\WalletController;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::bind('adminListing', function (string $value): Listing {
    return Listing::withTrashed()->where('public_id', $value)->firstOrFail();
});

$registerApiRoutes = static function (string $prefix, string $namePrefix): void {
    Route::prefix($prefix)->group(function () use ($namePrefix): void {
        Route::middleware(['auth:sanctum', 'suspended'])->group(function (): void {
            Route::get('/user', function (Request $request) {
                return $request->user();
            });

            Route::get('/wallet', [WalletController::class, 'index']);
            Route::post('/wallet/topup', [WalletController::class, 'topUp'])->middleware('throttle:payments');

            Route::get('/orders', [OrderController::class, 'index']);
            Route::get('/orders/{order:public_id}', [OrderController::class, 'show'])->whereUuid('order');
            Route::post('/orders', [OrderController::class, 'store']);
            Route::post('/orders/{order:public_id}/pay', [OrderController::class, 'pay'])
                ->whereUuid('order')
                ->middleware('throttle:payments');

            Route::post('/listings', [ListingController::class, 'store'])->middleware('throttle:uploads');
            Route::put('/listings/{listing:public_id}', [ListingController::class, 'update'])
                ->whereUuid('listing')
                ->middleware('throttle:uploads');
            Route::delete('/listings/{listing:public_id}', [ListingController::class, 'destroy'])->whereUuid('listing');
            Route::post('/listings/{listing:public_id}/report', [ListingController::class, 'report'])->whereUuid('listing');
            Route::post('/listings/{listing:public_id}/comments', [CommentController::class, 'store'])->whereUuid('listing');

            Route::middleware('admin')->prefix('admin')->group(function (): void {
                Route::get('/dashboard', [AdminDashboardController::class, 'index']);

                Route::get('/users', [AdminUserController::class, 'index']);
                Route::get('/users/{user:public_id}', [AdminUserController::class, 'show'])->whereUuid('user');
                Route::patch('/users/{user:public_id}/role', [AdminUserController::class, 'updateRole'])->whereUuid('user');
                Route::patch('/users/{user:public_id}/verification', [AdminUserController::class, 'updateVerification'])->whereUuid('user');
                Route::post('/users/{user:public_id}/suspend', [AdminUserController::class, 'suspend'])->whereUuid('user');
                Route::post('/users/{user:public_id}/unsuspend', [AdminUserController::class, 'unsuspend'])->whereUuid('user');

                Route::get('/listings', [AdminListingController::class, 'index']);
                Route::get('/listings/{adminListing:public_id}', [AdminListingController::class, 'show'])->whereUuid('adminListing');
                Route::patch('/listings/{adminListing:public_id}/status', [AdminListingController::class, 'updateStatus'])->whereUuid('adminListing');
                Route::delete('/listings/{adminListing:public_id}', [AdminListingController::class, 'destroy'])->whereUuid('adminListing');
                Route::post('/listings/{adminListing:public_id}/restore', [AdminListingController::class, 'restore'])->whereUuid('adminListing');

                Route::get('/reports', [AdminReportController::class, 'index']);
                Route::get('/reports/{report:public_id}', [AdminReportController::class, 'show'])->whereUuid('report');
                Route::patch('/reports/{report:public_id}/resolve', [AdminReportController::class, 'resolve'])->whereUuid('report');
                Route::patch('/reports/{report:public_id}/reopen', [AdminReportController::class, 'reopen'])->whereUuid('report');

                Route::get('/comments', [AdminCommentController::class, 'index']);
                Route::get('/comments/{comment:public_id}', [AdminCommentController::class, 'show'])->whereUuid('comment');
                Route::delete('/comments/{comment:public_id}', [AdminCommentController::class, 'destroy'])->whereUuid('comment');

                Route::get('/orders', [AdminOrderController::class, 'index']);
                Route::get('/orders/{order:public_id}', [AdminOrderController::class, 'show'])->whereUuid('order');
                Route::patch('/orders/{order:public_id}/cancel', [AdminOrderController::class, 'cancel'])->whereUuid('order');
                Route::post('/orders/{order:public_id}/refund', [AdminOrderController::class, 'refund'])->whereUuid('order');

                Route::get('/wallets', [AdminWalletController::class, 'index']);
                Route::get('/wallets/{user:public_id}', [AdminWalletController::class, 'show'])->whereUuid('user');
                Route::get('/transactions', [AdminTransactionController::class, 'index']);

                Route::get('/audit-logs', [AdminAuditLogController::class, 'index']);
                Route::get('/audit-logs/{auditLog:public_id}', [AdminAuditLogController::class, 'show'])->whereUuid('auditLog');
            });
        });

        Route::get('/listings', [ListingController::class, 'index']);
        Route::get('/listings/{listing:public_id}', [ListingController::class, 'show'])->whereUuid('listing');
        Route::get('/listings/{listing:public_id}/image', [ListingController::class, 'image'])
            ->middleware('signed')
            ->whereUuid('listing')
            ->name($namePrefix.'listings.image');
        Route::get('/listings/{listing:public_id}/comments', [CommentController::class, 'index'])->whereUuid('listing');
    });
};

$registerApiRoutes('', 'api.');
$registerApiRoutes('v1', 'api.v1.');
