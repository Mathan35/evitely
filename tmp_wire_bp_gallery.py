"""Wire birthday/party DesignGallery + theme cache busts for 8K assets."""

from pathlib import Path

# --- DesignGallery.php birthday cards ---
gallery = Path("app/Support/DesignGallery.php")
text = gallery.read_text(encoding="utf-8")

old_bday_cache = "            $cache = '?v=2';"
new_bday_cache = "            $cache = '?v=3';"
if old_bday_cache not in text:
    # already bumped?
    if "$cache = '?v=3';" not in text.split("birthdayDesigns")[1][:2000]:
        raise SystemExit("birthday cache line not found")
else:
    # Only replace first occurrence inside birthdayDesigns - be specific
    marker = "private static function birthdayDesigns"
    idx = text.index(marker)
    # find cache after marker
    sub_start = idx
    sub = text[sub_start:]
    if old_bday_cache not in sub:
        raise SystemExit("birthday cache in function not found")
    text = text[:sub_start] + sub.replace(old_bday_cache, new_bday_cache, 1)

old_bday_card = """            if ($kind === 'card') {
                $imagePath = public_path('images/gallery/birthday/blank/card-'.$key.'-mobile.jpg');
                $dimensions = getimagesize($imagePath);

                if ($dimensions === false) {
                    throw new \\RuntimeException('Unable to read birthday card image dimensions: '.$imagePath);
                }

                $design['image'] = "/images/gallery/birthday/blank/card-{$key}.jpg{$cache}";
                $design['image_mobile'] = "/images/gallery/birthday/blank/card-{$key}-mobile.jpg{$cache}";
                $design['image_desktop'] = "/images/gallery/birthday/blank/card-{$key}-desktop.jpg{$cache}";
                $design['image_width'] = $dimensions[0];
                $design['image_height'] = $dimensions[1];
            }"""

new_bday_card = """            if ($kind === 'card') {
                $imagePath = public_path('images/gallery/birthday/blank/card-'.$key.'-mobile.jpg');
                $dimensions = getimagesize($imagePath);

                if ($dimensions === false) {
                    throw new \\RuntimeException('Unable to read birthday card image dimensions: '.$imagePath);
                }

                $design['image'] = "/images/gallery/birthday/blank/card-{$key}.jpg{$cache}";
                $design['image_mobile'] = "/images/gallery/birthday/blank/card-{$key}-mobile.jpg{$cache}";
                $design['image_desktop'] = "/images/gallery/birthday/blank/card-{$key}-desktop.jpg{$cache}";
                $design['image_width'] = $dimensions[0];
                $design['image_height'] = $dimensions[1];
                $design['image_2x'] = "/images/gallery/birthday/super-res/card-{$key}-2x.webp{$cache}";
                $design['image_8k'] = "/images/gallery/birthday/super-res/card-{$key}-8k.webp{$cache}";

                $twoXPath = public_path('images/gallery/birthday/super-res/card-'.$key.'-2x.webp');
                $eightKPath = public_path('images/gallery/birthday/super-res/card-'.$key.'-8k.webp');
                $twoX = is_file($twoXPath) ? getimagesize($twoXPath) : false;
                $eightK = is_file($eightKPath) ? getimagesize($eightKPath) : false;
                $design['image_2x_width'] = $twoX !== false ? $twoX[0] : ($dimensions[0] * 2);
                $design['image_8k_width'] = $eightK !== false ? $eightK[0] : ($dimensions[0] * 8);
            }"""

if old_bday_card not in text:
    if "birthday/super-res/card-" in text:
        print("birthday super-res already wired")
    else:
        raise SystemExit("birthday card block not found")
else:
    text = text.replace(old_bday_card, new_bday_card, 1)
    print("birthday cards wired")

old_party = """        $designs = [];
        $cache = '?v=1';

        foreach ($suites as $index => $row) {
            [$key, $name, $style, $moods, $themeKey] = $row;
            $palette = self::palette('party', $themeKey, $index % 10);
            $imagePath = public_path('images/gallery/party/blank/card-'.$key.'-mobile.jpg');
            $dimensions = getimagesize($imagePath);

            if ($dimensions === false) {
                throw new \\RuntimeException('Unable to read party card image dimensions: '.$imagePath);
            }

            $designs[] = [
                'id' => 'party-card-'.$key,
                'name' => $name,
                'kind' => 'card',
                'style_key' => $key,
                'style' => $style,
                'moods' => array_values(array_unique(array_merge(['Top Rated'], $moods))),
                'kicker' => null,
                'layout' => 'quiet-frame',
                'format' => 'portrait',
                'theme' => $themeKey === 'playful' ? 'bollywood' : ($themeKey === 'elegant' ? 'classic' : ($themeKey === 'illustrated' ? 'south-indian' : ($themeKey === 'modern' ? 'modern' : $themeKey))),
                'event_type' => $occasion['event_type'],
                'image' => "/images/gallery/party/blank/card-{$key}.jpg{$cache}",
                'image_mobile' => "/images/gallery/party/blank/card-{$key}-mobile.jpg{$cache}",
                'image_desktop' => "/images/gallery/party/blank/card-{$key}-desktop.jpg{$cache}",
                'image_width' => $dimensions[0],
                'image_height' => $dimensions[1],
                'palette' => $palette,
                'sample' => array_merge($occasion['sample'], InvitationCopy::forGallery('party')),
            ];
        }"""

new_party = """        $designs = [];
        $cache = '?v=2';

        foreach ($suites as $index => $row) {
            [$key, $name, $style, $moods, $themeKey] = $row;
            $palette = self::palette('party', $themeKey, $index % 10);
            $imagePath = public_path('images/gallery/party/blank/card-'.$key.'-mobile.jpg');
            $dimensions = getimagesize($imagePath);

            if ($dimensions === false) {
                throw new \\RuntimeException('Unable to read party card image dimensions: '.$imagePath);
            }

            $twoXPath = public_path('images/gallery/party/super-res/card-'.$key.'-2x.webp');
            $eightKPath = public_path('images/gallery/party/super-res/card-'.$key.'-8k.webp');
            $twoX = is_file($twoXPath) ? getimagesize($twoXPath) : false;
            $eightK = is_file($eightKPath) ? getimagesize($eightKPath) : false;

            $designs[] = [
                'id' => 'party-card-'.$key,
                'name' => $name,
                'kind' => 'card',
                'style_key' => $key,
                'style' => $style,
                'moods' => array_values(array_unique(array_merge(['Top Rated'], $moods))),
                'kicker' => null,
                'layout' => 'quiet-frame',
                'format' => 'portrait',
                'theme' => $themeKey === 'playful' ? 'bollywood' : ($themeKey === 'elegant' ? 'classic' : ($themeKey === 'illustrated' ? 'south-indian' : ($themeKey === 'modern' ? 'modern' : $themeKey))),
                'event_type' => $occasion['event_type'],
                'image' => "/images/gallery/party/blank/card-{$key}.jpg{$cache}",
                'image_mobile' => "/images/gallery/party/blank/card-{$key}-mobile.jpg{$cache}",
                'image_desktop' => "/images/gallery/party/blank/card-{$key}-desktop.jpg{$cache}",
                'image_width' => $dimensions[0],
                'image_height' => $dimensions[1],
                'image_2x' => "/images/gallery/party/super-res/card-{$key}-2x.webp{$cache}",
                'image_8k' => "/images/gallery/party/super-res/card-{$key}-8k.webp{$cache}",
                'image_2x_width' => $twoX !== false ? $twoX[0] : ($dimensions[0] * 2),
                'image_8k_width' => $eightK !== false ? $eightK[0] : ($dimensions[0] * 8),
                'palette' => $palette,
                'sample' => array_merge($occasion['sample'], InvitationCopy::forGallery('party')),
            ];
        }"""

if old_party not in text:
    if "party/super-res/card-" in text:
        print("party super-res already wired")
    else:
        raise SystemExit("party card block not found")
else:
    text = text.replace(old_party, new_party, 1)
    print("party cards wired")

# Bump party link cache in GalleryMarketplace
mp = Path("app/Support/GalleryMarketplace.php")
mp_text = mp.read_text(encoding="utf-8")
old_mp = "if ($kind === 'link' && in_array($slug, ['corporate', 'baby-shower', 'party', 'bridal-shower', 'graduation', 'housewarming'], true)) {\n            return '?v=1';"
new_mp = """if ($slug === 'party') {
            return $kind === 'link' ? '?v=2' : '?v=2';
        }

        if ($kind === 'link' && in_array($slug, ['corporate', 'baby-shower', 'bridal-shower', 'graduation', 'housewarming'], true)) {
            return '?v=1';"""
if old_mp not in mp_text:
    print("WARN marketplace party cache not found")
else:
    mp_text = mp_text.replace(old_mp, new_mp, 1)
    tmp = mp.with_suffix(".php.tmp_bp")
    tmp.write_text(mp_text, encoding="utf-8")
    tmp.replace(mp)
    print("GalleryMarketplace party cache bumped")

tmp = gallery.with_suffix(".php.tmp_bp")
tmp.write_text(text, encoding="utf-8")
tmp.replace(gallery)
print("DesignGallery saved")

# Theme hero cache
for rel, old, new in [
    ("resources/js/components/marketing/site-previews/birthday-site-themes.ts", "?v=1", "?v=2"),
    ("resources/js/components/marketing/site-previews/party-site-themes.ts", "?v=1", "?v=2"),
]:
    p = Path(rel)
    t = p.read_text(encoding="utf-8")
    # Only hero src lines - replace all ?v=1 in these theme files carefully
    if "HeroSrc" in t or "heroSrc" in t or "hero-" in t:
        # birthdayHeroSrc / partyHeroSrc return lines
        t2 = t.replace("?v=1", "?v=2")
        tmp = p.with_suffix(p.suffix + ".tmp_bp")
        tmp.write_text(t2, encoding="utf-8")
        tmp.replace(p)
        print(f"bumped {rel}")
