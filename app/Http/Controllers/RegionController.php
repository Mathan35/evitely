<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/** Saves the visitor's India / International / Automatic choice and reloads the page they were on. */
class RegionController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        $choice = $request->validate(['audience' => ['required', 'in:in,intl,auto']])['audience'];

        cookie()->queue($choice === 'auto'
            ? cookie()->forget('marketing_audience')
            : cookie('marketing_audience', $choice, 60 * 24 * 30));

        return redirect()->to($this->returnPath($request), 303);
    }

    /** Same-site path only, without ?audience=, which would override the new choice. */
    private function returnPath(Request $request): string
    {
        $parts = parse_url(url()->previous('/')) ?: [];

        if (($parts['host'] ?? $request->getHost()) !== $request->getHost()) {
            return '/';
        }

        parse_str($parts['query'] ?? '', $query);
        unset($query['audience']);

        return '/'.ltrim($parts['path'] ?? '', '/').($query !== [] ? '?'.http_build_query($query) : '');
    }
}
