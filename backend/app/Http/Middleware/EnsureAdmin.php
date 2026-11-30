<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || Gate::forUser($user)->denies('access-admin')) {
            abort(403, 'This action requires administrator privileges.');
        }

        return $next($request);
    }
}
