<?php

namespace App\Support;

use App\Models\Wedding;

/**
 * Absolute image URL for invite link previews (WhatsApp / iMessage / social OG).
 *
 * Prefer the live hero guests see, then cover photo, then the gallery template hero —
 * never the site logo.
 */
final class InviteShareImage
{
    public static function absoluteUrl(Wedding $wedding): ?string
    {
        $path = self::path($wedding);

        if ($path === null) {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        return url($path);
    }

    /**
     * Root-relative public path suitable for og:image after url().
     */
    public static function path(Wedding $wedding): ?string
    {
        $wedding->loadMissing(['setting', 'card']);
        $details = is_array($wedding->setting?->details) ? $wedding->setting->details : [];

        $hero = is_string($details['hero_image'] ?? null) ? trim((string) $details['hero_image']) : '';
        if ($hero !== '') {
            $url = PublicMedia::urlIfExists($hero);
            if ($url !== null) {
                return $url;
            }
        }

        $cover = PublicMedia::urlIfExists($wedding->cover_image);
        if ($cover !== null) {
            return $cover;
        }

        $templateHero = self::galleryTemplateHeroPath($wedding);
        if ($templateHero !== null) {
            return $templateHero;
        }

        $cardPreview = $wedding->card?->preview_path;
        if (is_string($cardPreview) && trim($cardPreview) !== '') {
            return PublicMedia::urlIfExists($cardPreview);
        }

        return null;
    }

    private static function galleryTemplateHeroPath(Wedding $wedding): ?string
    {
        $template = WeddingGalleryPresentation::linkTemplate($wedding);
        $slug = is_string($template['slug'] ?? null) ? trim((string) $template['slug']) : '';
        $styleKey = is_string($template['design']['style_key'] ?? null)
            ? trim((string) $template['design']['style_key'])
            : '';

        if ($slug === '' || $styleKey === '') {
            return null;
        }

        // Desktop hero is landscape — best aspect for WhatsApp / Open Graph cards.
        $relative = 'images/gallery/previews/'.$slug.'/'.$styleKey.'-hero-desktop.jpg';
        if (! is_file(public_path($relative))) {
            $relative = 'images/gallery/previews/'.$slug.'/'.$styleKey.'-hero-mobile.jpg';
            if (! is_file(public_path($relative))) {
                return null;
            }
        }

        return '/'.$relative;
    }
}
