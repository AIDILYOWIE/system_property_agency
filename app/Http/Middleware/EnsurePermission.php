<?php

namespace App\Http\Middleware;

use App\Support\Access;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    /**
     * Enforce centralized route-level permission rules for every authenticated request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $required = Access::requiredForRequest($request);

        if ($required !== null && ! Access::can($request->user(), $required)) {
            abort(403, 'Akses ditolak. Anda tidak memiliki izin untuk melakukan aksi ini.');
        }

        return $next($request);
    }
}
