from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

with Image.open("public/images/gallery/birthday/blank/card-neon-glow-mobile.jpg") as im:
    bw, bh = im.size
print("neon blank", bw, bh)

two = Path("public/images/gallery/birthday/super-res/card-neon-glow-2x.webp")
eight = Path("public/images/gallery/birthday/super-res/card-neon-glow-8k.webp")
with Image.open(two) as im:
    tw, th = im.size
with Image.open(eight) as im:
    ew, eh = im.size
print("2x", tw, th, "8k", ew, eh)

# DesignGallery party cache v2 -> v3
g = Path("app/Support/DesignGallery.php")
gt = g.read_text(encoding="utf-8")
# Only the partyCardDesigns cache
marker = "function partyCardDesigns"
i = gt.find(marker)
if i < 0:
    raise SystemExit("partyCardDesigns missing")
chunk = gt[i : i + 1200]
if "cache = '?v=2'" in chunk:
    gt = gt[:i] + chunk.replace("cache = '?v=2'", "cache = '?v=3'", 1) + gt[i + 1200 :]
    tmp = g.with_suffix(".php.tmp_v3")
    tmp.write_text(gt, encoding="utf-8")
    tmp.replace(g)
    print("party cache -> v3")
elif "cache = '?v=3'" in chunk:
    print("party cache already v3")
else:
    print("WARN party cache not found in chunk")

# birthday link already patched via strreplace hopefully
if "birthday-link-{$stem}.jpg?v=3" in gt or 'birthday-link-{$stem}.jpg?v=3' in Path("app/Support/DesignGallery.php").read_text(encoding="utf-8"):
    print("birthday link v3 ok")

# Update DesignGalleryTest birthday dims + srcset
test = Path("tests/Feature/DesignGalleryTest.php")
tt = test.read_text(encoding="utf-8")
replacements = [
    (
        "->where('gallery.cards.0.image_width', 585)\n                ->where('gallery.cards.0.image_height', 4096)",
        f"->where('gallery.cards.0.image_width', {bw})\n                ->where('gallery.cards.0.image_height', {bh})\n                ->where('gallery.cards.0.image_2x', '/images/gallery/birthday/super-res/card-neon-glow-2x.webp?v=3')\n                ->where('gallery.cards.0.image_8k', '/images/gallery/birthday/super-res/card-neon-glow-8k.webp?v=3')",
    ),
]
for old, new in replacements:
    if old not in tt:
        if f"image_width', {bw}" in tt:
            print("birthday test dims already updated")
        else:
            raise SystemExit(f"birthday test block missing:\n{old}")
    else:
        tt = tt.replace(old, new, 1)
        print("birthday test dims updated")

tmp = test.with_suffix(".php.tmp_bp")
tmp.write_text(tt, encoding="utf-8")
tmp.replace(test)
print("tests saved")
