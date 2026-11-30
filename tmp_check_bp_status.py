from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

for occ in ["birthday", "party"]:
    blanks = sorted(Path(f"public/images/gallery/{occ}/blank").glob("card-*-mobile.jpg"))
    sr = Path(f"public/images/gallery/{occ}/super-res")
    eights = sorted(sr.glob("card-*-8k.webp")) if sr.exists() else []
    heroes = sorted(Path(f"public/images/gallery/previews/{occ}").glob("*-hero-*.jpg"))
    print(f"\n{occ}: blanks={len(blanks)} 8k={len(eights)} heroes={len(heroes)}")
    if blanks:
        with Image.open(blanks[0]) as im:
            print("  blank0", blanks[0].name, im.size)
        with Image.open(blanks[-1]) as im:
            print("  blankN", blanks[-1].name, im.size)
    hero_sizes = set()
    for f in heroes:
        with Image.open(f) as im:
            hero_sizes.add(im.size)
    print("  hero sizes", hero_sizes)

g = Path("app/Support/DesignGallery.php").read_text(encoding="utf-8")
print("\nbday super-res wired:", "birthday/super-res/card-" in g)
print("party super-res wired:", "party/super-res/card-" in g)
# birthday cache
idx = g.find("function birthdayDesigns")
chunk = g[idx : idx + 3500]
print("birthday cache v3:", "cache = '?v=3'" in chunk)
idx = g.find("function partyCardDesigns")
chunk = g[idx : idx + 2500]
print("party cache v2:", "cache = '?v=2'" in chunk)
print("party image_8k:", "image_8k" in chunk)
