<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureNotBlocked
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->is_blocked) {
            return response()->json([
                'message' => 'Your account has been blocked by the administrator.',
            ], 403);
        }

        return $next($request);
    }
}
