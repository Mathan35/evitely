<?php

namespace App\Support;

use App\Models\Wedding;

/**
 * Absolute image URL for invite link previews (WhatsApp / iMessage / social OG).
 *
 * WhatsApp large previews need a wide landscape image. Portrait mobile heroes make
 * the card look skinny with sparse text under a tall photo — always prefer 16:9 art.
 */
final class InviteShareImage
{
    /** Cache-bust when share crop rules change (WhatsApp caches aggressively). */
    private const CACHE_BUST = 'v=share3';

    /**
     * @return array{url: string, width: int, height: int}|null
     */
    public static function meta(Wedding $wedding): ?array
    {
        $path = self::path($wedding);

        if ($path === null) {
            return null;
        }

        $absolute = str_starts_with($path, 'http://') || str_starts_with($path, 'https://')
            ? $path
            : url($path);

        $dims = self::dimensionsFor($path);

        return [
            'url' => self::withCacheBust($absolute),
            'width' => $dims[0],
            'height' => $dims[1],
        ];
    }

    public static function absoluteUrl(Wedding $wedding): ?string
    {
        return self::meta($wedding)['url'] ?? null;
    }

    /**
     * Root-relative public path (landscape-first) suitable for og:image.
     */
    public static function path(Wedding $wedding): ?string
    {
        $wedding->loadMissing(['setting', 'card']);
        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];

        $candidates = [];

        $hero = is_string($details['hero_image'] ?? null) ? trim((string) $details['hero_image']) : '';
        if ($hero !== '') {
            $candidates[] = self::preferLandscapeVariant($hero);
        }

        $cover = PublicMedia::urlIfExists($wedding->cover_image);
        if ($cover !== null) {
            $candidates[] = $cover;
        }

        $linkArt = self::galleryLinkLandscapePath($wedding);
        if ($linkArt !== null) {
            $candidates[] = $linkArt;
        }

        $desktopHero = self::galleryTemplateDesktopHeroPath($wedding);
        if ($desktopHero !== null) {
            $candidates[] = $desktopHero;
        }

        $cardPreview = $wedding->card?->preview_path;
        if (is_string($cardPreview) && trim($cardPreview) !== '') {
            $cardUrl = PublicMedia::urlIfExists($cardPreview);
            if ($cardUrl !== null) {
                $candidates[] = $cardUrl;
            }
        }

        foreach ($candidates as $candidate) {
            $url = PublicMedia::urlIfExists($candidate) ?? (self::publicFileExists($candidate) ? self::normalizePublicPath($candidate) : null);
            if ($url === null) {
                continue;
            }

            if (self::isLandscapeEnough($url)) {
                return self::normalizePublicPath($url);
            }
        }

        // Last resort: first existing candidate even if portrait.
        foreach ($candidates as $candidate) {
            $url = PublicMedia::urlIfExists($candidate) ?? (self::publicFileExists($candidate) ? self::normalizePublicPath($candidate) : null);
            if ($url !== null) {
                return self::normalizePublicPath($url);
            }
        }

        return null;
    }

    /**
     * Map stock preview heroes to wide, WhatsApp-friendly link art (1920×1080)
     * before falling back to desktop 16:9 masters.
     */
    private static function preferLandscapeVariant(string $pathOrUrl): string
    {
        $value = trim($pathOrUrl);

        if (preg_match(
            '#/images/gallery/previews/([^/]+)/([^/]+)-hero-(?:mobile|desktop)\.(jpe?g|webp|png)#i',
            $value,
            $m,
        ) === 1) {
            $slug = $m[1];
            $style = $m[2];
            $ext = $m[3];

            $link = '/images/gallery/'.$slug.'/link-'.$style.'.'.$ext;
            if (self::publicFileExists($link)) {
                return $link;
            }

            $desktop = '/images/gallery/previews/'.$slug.'/'.$style.'-hero-desktop.'.$ext;
            if (self::publicFileExists($desktop)) {
                return $desktop;
            }
        }

        return $value;
    }

    private static function galleryLinkLandscapePath(Wedding $wedding): ?string
    {
        [$slug, $styleKey] = self::templateSlugAndStyle($wedding);

        if ($slug === null || $styleKey === null) {
            return null;
        }

        $relative = 'images/gallery/'.$slug.'/link-'.$styleKey.'.jpg';

        return is_file(public_path($relative)) ? '/'.$relative : null;
    }

    private static function galleryTemplateDesktopHeroPath(Wedding $wedding): ?string
    {
        [$slug, $styleKey] = self::templateSlugAndStyle($wedding);

        if ($slug === null || $styleKey === null) {
            return null;
        }

        $relative = 'images/gallery/previews/'.$slug.'/'.$styleKey.'-hero-desktop.jpg';

        return is_file(public_path($relative)) ? '/'.$relative : null;
    }

    /**
     * @return array{0: string|null, 1: string|null}
     */
    private static function templateSlugAndStyle(Wedding $wedding): array
    {
        $template = WeddingGalleryPresentation::linkTemplate($wedding);
        $slug = is_string($template['slug'] ?? null) ? trim((string) $template['slug']) : '';
        $styleKey = is_string($template['design']['style_key'] ?? null)
            ? trim((string) $template['design']['style_key'])
            : '';

        if ($slug === '' || $styleKey === '') {
            return [null, null];
        }

        return [$slug, $styleKey];
    }

    private static function isLandscapeEnough(string $pathOrUrl): bool
    {
        if (str_contains($pathOrUrl, '-hero-mobile.')) {
            return false;
        }

        if (str_contains($pathOrUrl, '-hero-desktop.') || str_contains($pathOrUrl, '/link-')) {
            return true;
        }

        $local = self::localFilesystemPath($pathOrUrl);
        if ($local === null || ! is_file($local)) {
            // Unknown remote upload — assume usable; WhatsApp still needs something.
            return true;
        }

        $size = @getimagesize($local);
        if ($size === false || ($size[0] ?? 0) < 1 || ($size[1] ?? 0) < 1) {
            return true;
        }

        // Require clearly wider than tall (WhatsApp large preview).
        return ($size[0] / $size[1]) >= 1.25;
    }

    /**
     * @return array{0: int, 1: int}
     */
    private static function dimensionsFor(string $pathOrUrl): array
    {
        $local = self::localFilesystemPath($pathOrUrl);
        if ($local !== null && is_file($local)) {
            $size = @getimagesize($local);
            if ($size !== false && ($size[0] ?? 0) > 0 && ($size[1] ?? 0) > 0) {
                return [(int) $size[0], (int) $size[1]];
            }
        }

        // Declared OG size WhatsApp expects for summary_large_image.
        return [1200, 630];
    }

    private static function localFilesystemPath(string $pathOrUrl): ?string
    {
        $path = PublicMedia::url($pathOrUrl) ?? $pathOrUrl;
        $path = parse_url($path, PHP_URL_PATH) ?: $path;
        $path = is_string($path) ? $path : '';

        if ($path === '') {
            return null;
        }

        if (str_starts_with($path, '/storage/')) {
            $relative = ltrim(substr($path, strlen('/storage/')), '/');

            return $relative !== '' ? storage_path('app/public/'.$relative) : null;
        }

        if (str_starts_with($path, '/images/') || str_starts_with($path, 'images/')) {
            return public_path(ltrim($path, '/'));
        }

        if (is_file(public_path(ltrim($path, '/')))) {
            return public_path(ltrim($path, '/'));
        }

        return null;
    }

    private static function publicFileExists(string $pathOrUrl): bool
    {
        $local = self::localFilesystemPath($pathOrUrl);

        return $local !== null && is_file($local);
    }

    private static function normalizePublicPath(string $pathOrUrl): string
    {
        $url = PublicMedia::url($pathOrUrl) ?? $pathOrUrl;
        $path = parse_url($url, PHP_URL_PATH);

        return is_string($path) && $path !== '' ? $path : $url;
    }

    private static function withCacheBust(string $url): string
    {
        if (str_contains($url, 'v=share')) {
            return $url;
        }

        return $url.(str_contains($url, '?') ? '&' : '?').self::CACHE_BUST;
    }
}
