<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\PathTraversalDetected;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Serve public-disk uploads at /storage/* without Laravel's private-disk
 * ServeFile signature gate (which 404s in production when the wrong disk is bound).
 */
class PublicMediaController extends Controller
{
    public function __invoke(Request $request, string $path): StreamedResponse
    {
        $relative = ltrim(str_replace('\\', '/', $path), '/');

        abort_if($relative === '' || str_contains($relative, '..'), 404);

        try {
            $disk = Storage::disk('public');
            abort_unless($disk->exists($relative), 404);

            return $disk->response($relative, null, [
                'Cache-Control' => 'public, max-age=31536000, immutable',
            ]);
        } catch (PathTraversalDetected) {
            abort(404);
        }
    }
}
