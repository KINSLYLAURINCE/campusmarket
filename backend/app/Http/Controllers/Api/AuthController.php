<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\VerifyLoginOtpRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Http\Resources\WalletResource;
use App\Models\User;
use App\Services\AdminLoginOtpService;
use App\Support\Audit;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private readonly AdminLoginOtpService $otpService) {}

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:30', 'regex:/^\+?[0-9\s\-]{8,20}$/'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()->symbols()],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'],
            'password' => Hash::make($data['password']),
        ]);

        event(new Registered($user));
        Auth::login($user);
        $request->session()->regenerate();

        return response()->json(['user' => new UserResource($user)], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = $request->validateCredentials();

        if ($user->role === 'admin') {
            $this->ensureOtpResendIsAllowed($request, $user->email);
            $this->otpService->sendOtp($user, $request->boolean('remember'));
            Audit::log('admin_otp_requested', 'user', $user->id, ['email' => $user->email], $user);

            return response()->json([
                'two_factor_required' => true,
                'email' => $user->email,
                'message' => 'A verification code has been sent to your email address.',
            ]);
        }

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return response()->json(['user' => new UserResource($user)]);
    }

    public function verifyLoginOtp(VerifyLoginOtpRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = User::query()
            ->where('email', $data['email'])
            ->where('role', 'admin')
            ->first();

        $remember = $user ? $this->otpService->consume($user, $data['otp']) : null;

        if ($user === null || $remember === null) {
            if ($user) {
                Audit::log('admin_otp_failed', 'user', $user->id, ['email' => $user->email], $user);
            }

            throw ValidationException::withMessages([
                'otp' => ['The verification code is invalid or has expired.'],
            ]);
        }

        Auth::login($user, $remember);
        $request->session()->regenerate();
        Audit::log('admin_otp_verified', 'user', $user->id, ['email' => $user->email], $user);

        return response()->json([
            'user' => new UserResource($user),
            'message' => 'Verification code confirmed.',
        ]);
    }

    private function ensureOtpResendIsAllowed(Request $request, string $email): void
    {
        $normalizedEmail = mb_strtolower(trim($email));

        $this->hitOtpResendLimit(
            'admin-login-otp:ip:'.$normalizedEmail.'|'.$request->ip(),
            5
        );
        $this->hitOtpResendLimit(
            'admin-login-otp:account:'.$normalizedEmail,
            20
        );
    }

    private function hitOtpResendLimit(string $key, int $maxAttempts): void
    {
        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            $seconds = RateLimiter::availableIn($key);

            throw ValidationException::withMessages([
                'email' => __('auth.throttle', [
                    'seconds' => $seconds,
                    'minutes' => ceil($seconds / 60),
                ]),
            ]);
        }

        RateLimiter::hit($key, 60);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        Auth::forgetGuards();

        return response()->json(['ok' => true]);
    }

    public function session(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['user' => null, 'wallet' => null]);
        }

        return response()->json([
            'user' => new UserResource($user),
            'wallet' => new WalletResource($user->wallet),
        ]);
    }
}
