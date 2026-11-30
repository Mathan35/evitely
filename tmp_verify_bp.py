from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
out = []

for occ in ["birthday", "party"]:
    blanks = sorted(Path(f"public/images/gallery/{occ}/blank").glob("card-*-mobile.jpg"))
    sr = Path(f"public/images/gallery/{occ}/super-res")
    eights = sorted(sr.glob("card-*-8k.webp")) if sr.exists() else []
    heroes = sorted(Path(f"public/images/gallery/previews/{occ}").glob("*-hero-*.jpg"))
    big_heroes = 0
    for h in heroes:
        with Image.open(h) as im:
            if max(im.size) >= 7000:
                big_heroes += 1
    out.append(f"{occ}: blanks={len(blanks)} 8k_webp={len(eights)} heroes_8k={big_heroes}/{len(heroes)}")
    if blanks:
        with Image.open(blanks[0]) as im:
            out.append(f"  {blanks[0].name} {im.size}")

g = Path("app/Support/DesignGallery.php").read_text(encoding="utf-8")
out.append(f"birthday cache v3: {\"cache = '?v=3'\" in g[g.find('function birthdayDesigns'):g.find('function birthdayDesigns')+3000]}")
out.append(f"party cache v3: {\"cache = '?v=3'\" in g[g.find('function partyCardDesigns'):g.find('function partyCardDesigns')+1500]}")
Path("storage/app/tmp_verify_bp.txt").write_text("\n".join(out), encoding="utf-8")
print("ok")
