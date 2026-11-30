from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

for occ in ["birthday", "party"]:
    for sub in [".", "blank", "super-res"]:
        root = Path("public/images/gallery") / occ / ("" if sub == "." else sub)
        if sub == ".":
            root = Path("public/images/gallery") / occ
        if not root.exists():
            print(f"MISSING {root}")
            continue
        all_files = list(root.glob("*"))
        samples = sorted(
            list(root.glob("card-*.jpg"))
            + list(root.glob("card-*.webp"))
            + list(root.glob("link-*.jpg"))
            + list(root.glob("*-hero-*.jpg"))
        )[:8]
        print(f"\n=== {root} ({len(all_files)} entries) ===")
        for f in samples:
            if not f.is_file():
                continue
            with Image.open(f) as im:
                print(f"  {f.name}: {im.size} kb={f.stat().st_size // 1024}")

    prev = Path("public/images/gallery/previews") / occ
    if prev.exists():
        heroes = sorted(prev.glob("*-hero-*.jpg"))
        print(f"\n=== {prev} heroes={len(heroes)} ===")
        for f in heroes[:4]:
            with Image.open(f) as im:
                print(f"  {f.name}: {im.size} kb={f.stat().st_size // 1024}")
