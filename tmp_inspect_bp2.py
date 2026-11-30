from pathlib import Path
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

# Birthday super-res samples
sr = Path("public/images/gallery/birthday/super-res")
files = sorted(sr.glob("*-8k.webp"))
print(f"birthday 8k count: {len(files)}")
for f in files[:5]:
    with Image.open(f) as im:
        print(f"  {f.name}: {im.size} kb={f.stat().st_size//1024}")

# Also 2x/4x naming
for pat in ["*-2x.webp", "*-4x.webp", "birthday-card-*.webp"]:
    matches = sorted(sr.glob(pat))
    print(f"{pat}: {len(matches)}")
    if matches:
        with Image.open(matches[0]) as im:
            print(f"  sample {matches[0].name}: {im.size}")

# Birthday root birthday-card-* sources
root = Path("public/images/gallery/birthday")
srcs = sorted(root.glob("birthday-card-*.jpg"))
print(f"\nbirthday-card sources: {len(srcs)}")
for f in srcs[:4]:
    with Image.open(f) as im:
        print(f"  {f.name}: {im.size}")

# Party link sizes
party = Path("public/images/gallery/party")
for f in sorted(party.glob("link-*.jpg"))[:4]:
    with Image.open(f) as im:
        print(f"party {f.name}: {im.size}")

# Check for onnx model
for p in [
    Path("storage/models"),
    Path("models"),
    Path("scripts"),
    Path("."),
]:
    if p.exists():
        for m in p.rglob("*.onnx"):
            if "node_modules" in str(m) or "vendor" in str(m):
                continue
            print("onnx", m, m.stat().st_size // (1024 * 1024), "MB")
