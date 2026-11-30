from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import numpy as np

Image.MAX_IMAGE_PIXELS = None

key = "neon-glow"
blank = Image.open(f"public/images/gallery/birthday/blank/card-{key}-mobile.jpg").convert("RGB")
src = Image.open(f"public/images/gallery/birthday/birthday-card-{key}.jpg").convert("RGB")
sr4 = Image.open(f"public/images/gallery/birthday/super-res/birthday-card-{key}-4x.webp").convert("RGB")
sr8 = Image.open(f"public/images/gallery/birthday/super-res/birthday-card-{key}-8k.webp").convert("RGB")
print("blank", blank.size)
print("src", src.size)
print("4x", sr4.size)
print("8k", sr8.size)

# Are blank and src the same content different crop?
b = blank.resize((256, 256), Image.Resampling.LANCZOS)
s = src.resize((256, 256), Image.Resampling.LANCZOS)
diff = ImageChops.difference(b, s)
stat = ImageStat.Stat(diff)
print("mean abs diff blank vs src (resized square)", stat.mean)

# Party blank sample
p = Image.open("public/images/gallery/party/blank/card-confetti-hats-mobile.jpg")
print("party blank", p.size)
link = Path("public/images/gallery/party/link-neon-glow.jpg")
if link.exists():
    with Image.open(link) as im:
        print("party link-neon-glow", im.size, im.stat().st_size if False else "")
    print("party link kb", link.stat().st_size // 1024)

# birthday link
for name in ["birthday-link-neon-glow.jpg", "link-neon-glow.jpg"]:
    pth = Path("public/images/gallery/birthday") / name
    if pth.exists():
        with Image.open(pth) as im:
            print(name, im.size, pth.stat().st_size // 1024, "kb")
