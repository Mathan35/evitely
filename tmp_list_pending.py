from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

print("=== Birthday heroes still < 7000 long edge ===")
for f in sorted(Path("public/images/gallery/previews/birthday").glob("*-hero-*.jpg")):
    with Image.open(f) as im:
        if max(im.size) < 7000:
            print(f"  {f.name}: {im.size}")

print("\n=== DesignGallery snippets ===")
g = Path("app/Support/DesignGallery.php").read_text(encoding="utf-8")
for name in ["birthdayDesigns", "partyCardDesigns"]:
    i = g.find(f"function {name}")
    print(f"\n--- {name} ---")
    print(g[i : i + 800][:800])
