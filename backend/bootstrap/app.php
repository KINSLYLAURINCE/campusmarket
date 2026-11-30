<?php

use App\Http\Controllers\Api\ListingController;
use App\Http\Middleware\EnsureAdmin;
use App\Http\Middleware\EnsureEmailIsVerified;
use App\Http\Middleware\EnsureNotSuspended;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

$isApiRequest = static fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

$isServerErrorException = static fn (Throwable $exception): bool => ! $exception instanceof HttpExceptionInterface
    || $exception->getStatusCode() >= 500;

$sanitizeForLog = static function (string $value): string {
    $redacted = preg_replace(
        '/\b(password|passwd|otp|token|secret|authorization|api[_-]?key)\b\s*[:=]\s*[^\s,;}]+/i',
        '$1=[redacted]',
        $value
    );

    return mb_substr($redacted ?? '', 0, 300);
};

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [
            EnsureFrontendRequestsAreStateful::class,
            'throttle:api',
        ]);

        $middleware->alias([
            'verified' => EnsureEmailIsVerified::class,
            'admin' => EnsureAdmin::class,
            'suspended' => EnsureNotSuspended::class,
            'signed' => static function (Request $request, Closure $next) {
                if (
                    $request->hasValidSignature()
                    || (
                        $request->routeIs('api.listings.image', 'api.v1.listings.image')
                        && ListingController::hasValidImageSignature($request)
                    )
                ) {
                    return $next($request);
                }

                throw new InvalidSignatureException;
            },
        ]);

        $middleware->append(SecurityHeaders::class);

    })
    ->withExceptions(function (Exceptions $exceptions) use ($isApiRequest, $isServerErrorException, $sanitizeForLog): void {
        $exceptions->dontReportWhen(
            static function (Throwable $exception) use ($isApiRequest, $isServerErrorException): bool {
                $request = request();

                return config('app.debug') === false
                    && $request instanceof Request
                    && $isApiRequest($request)
                    && $isServerErrorException($exception);
            }
        );

        $exceptions->respond(
            static function (Response $response, Throwable $exception, Request $request) use ($isApiRequest, $isServerErrorException, $sanitizeForLog): Response {
                if (
                    config('app.debug') !== false
                    || $response->getStatusCode() < 500
                    || ! $isApiRequest($request)
                    || ! $isServerErrorException($exception)
                ) {
                    return $response;
                }

                Log::error('api.unhandled_exception', [
                    'exception' => $exception::class,
                    'code' => $exception->getCode(),
                    'message' => $sanitizeForLog($exception->getMessage()),
                    'method' => $request->method(),
                    'path' => $request->path(),
                ]);

                return response()->json(['message' => 'Server Error'], 500);
            }
        );
    })->create();
