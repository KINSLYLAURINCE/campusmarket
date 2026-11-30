<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\PasswordResetController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return ['Laravel' => app()->version()];
});

$registerAuthRoutes = static function (string $prefix): void {
    Route::prefix($prefix)->group(function (): void {
        Route::get('/session', [AuthController::class, 'session']);
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');
        Route::post('/verify-login-otp', [AuthController::class, 'verifyLoginOtp'])->middleware('throttle:auth');
        Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
        Route::post('/forgot-password', [PasswordResetController::class, 'sendOtp'])->middleware('throttle:password-reset');
        Route::post('/verify-reset-otp', [PasswordResetController::class, 'verifyOtp'])->middleware('throttle:password-reset');
        Route::post('/reset-password', [PasswordResetController::class, 'resetPassword'])->middleware('throttle:password-reset');
    });
};

$registerAuthRoutes('api');
$registerAuthRoutes('api/v1');

require __DIR__.'/auth.php';
