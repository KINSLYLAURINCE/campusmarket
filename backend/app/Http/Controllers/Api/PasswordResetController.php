<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\ResetPasswordRequest;
use App\Http\Requests\Api\SendPasswordResetOtpRequest;
use App\Http\Requests\Api\VerifyPasswordResetOtpRequest;
use App\Services\PasswordResetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class PasswordResetController extends Controller
{
    public function __construct(private readonly PasswordResetService $service) {}

    public function sendOtp(SendPasswordResetOtpRequest $request): JsonResponse
    {
        $data = $request->validated();

        $this->service->sendOtp($data['email']);

        return response()->json([
            'message' => 'If the account exists, a verification code has been sent.',
        ]);
    }

    public function verifyOtp(VerifyPasswordResetOtpRequest $request): JsonResponse
    {
        $data = $request->validated();

        if (! $this->service->verifyOtp($data['email'], $data['otp'])) {
            throw ValidationException::withMessages([
                'otp' => ['The verification code is invalid or has expired.'],
            ]);
        }

        return response()->json([
            'message' => 'Verification code confirmed.',
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $data = $request->validated();

        if (! $this->service->resetPassword($data['email'], $data['otp'], $data['password'], $request)) {
            throw ValidationException::withMessages([
                'otp' => ['The verification code is invalid or has expired.'],
            ]);
        }

        return response()->json([
            'message' => 'Your password has been reset. You can now sign in.',
        ]);
    }
}
