"""
Upscale every gallery site hero to true 8K UHD, keeping the same photo.

Desktop: 3840×2160 → 7680×4320
Mobile:  2160×3840 → 4320×7680

Uses iterative back-projection (same approach as tmp_hero_quality.py) so
detail is recovered without inventing a new image.
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PREVIEWS = ROOT / "public" / "images" / "gallery" / "previews"

OCCASIONS = [
    "wedding",
    "baby-shower",
    "graduation",
    "birthday",
    "party",
    "bridal-shower",
    "corporate",
    "housewarming",
    "custom",
]

DESKTOP_8K = (7680, 4320)
MOBILE_8K = (4320, 7680)
IBP_ITERS = 1


def ibp_scale(img: np.ndarray, scale: float) -> np.ndarray:
    src_h, src_w = img.shape[:2]
    tw = max(1, int(round(src_w * scale)))
    th = max(1, int(round(src_h * scale)))
    src = img.astype(np.float32)
    hr = cv2.resize(img, (tw, th), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    for _ in range(IBP_ITERS):
        down = cv2.resize(hr, (src_w, src_h), interpolation=cv2.INTER_AREA)
        err = src - down
        err_up = cv2.resize(err, (tw, th), interpolation=cv2.INTER_LANCZOS4)
        hr = np.clip(hr + 0.75 * err_up, 0, 255)
    return hr


def unsharp(img: np.ndarray, amount: float, sigma: float) -> np.ndarray:
    blur = cv2.GaussianBlur(img, (0, 0), sigma)
    return np.clip(img * amount + blur * (1.0 - amount), 0, 255)


def to_exact(img: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    target_w, target_h = size
    h, w = img.shape[:2]
    if (w, h) == (target_w, target_h):
        return img

    # Exact 2× path (4K→8K): light IBP + unsharp. Keeps the same photo, sharper edges.
    if (w * 2, h * 2) == (target_w, target_h):
        hr = ibp_scale(img, 2.0)
        hr = unsharp(hr, 1.35, 0.95)
        return np.clip(hr, 0, 255).astype(np.uint8)

    scale = max(target_w / w, target_h / h)
    if scale > 1.01:
        hr = ibp_scale(img, scale)
        hr = unsharp(hr, 1.35, 0.95)
    else:
        hr = img.astype(np.float32)

    out = cv2.resize(hr, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)
    out = unsharp(out, 1.15, 1.15)
    return np.clip(out, 0, 255).astype(np.uint8)


def encode_jpeg(path: Path, img: np.ndarray) -> None:
    tmp = path.with_name(path.name + ".writing.jpg")
    params = [
        int(cv2.IMWRITE_JPEG_QUALITY),
        93,
        int(cv2.IMWRITE_JPEG_OPTIMIZE),
        1,
        int(cv2.IMWRITE_JPEG_PROGRESSIVE),
        1,
    ]
    if not cv2.imwrite(str(tmp), img, params):
        raise RuntimeError(f"Failed to write {tmp}")
    size = tmp.stat().st_size
    if size > 9_500_000:
        params[1] = 88
        if not cv2.imwrite(str(tmp), img, params):
            raise RuntimeError(f"Failed to rewrite {tmp}")
    os.replace(tmp, path)


def process_file(path: Path, overwrite: bool) -> str:
    name = path.name
    if name.endswith("-hero-desktop.jpg"):
        target = DESKTOP_8K
    elif name.endswith("-hero-mobile.jpg"):
        target = MOBILE_8K
    else:
        return f"skip {name}"

    img = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if img is None:
        raise RuntimeError(f"Unable to read {path}")

    h, w = img.shape[:2]
    if not overwrite and (w, h) == target:
        return f"ok {name} already {w}x{h}"

    out = to_exact(img, target)
    encode_jpeg(path, out)
    kb = path.stat().st_size // 1024
    return f"ok {name} {w}x{h} -> {out.shape[1]}x{out.shape[0]} ({kb}kb)"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--overwrite", action="store_true", help="Rebuild even if already 8K")
    parser.add_argument(
        "--occasion",
        action="append",
        choices=OCCASIONS,
        help="Limit to one or more occasions (default: all)",
    )
    args = parser.parse_args()
    occasions = args.occasion or OCCASIONS

    total = 0
    for occasion in occasions:
        folder = PREVIEWS / occasion
        if not folder.is_dir():
            print(f"{occasion}: missing folder")
            continue
        paths = sorted(folder.glob("*-hero-desktop.jpg")) + sorted(folder.glob("*-hero-mobile.jpg"))
        print(f"\n=== {occasion} ({len(paths)} heroes) ===", flush=True)
        for path in paths:
            msg = process_file(path, overwrite=args.overwrite)
            print(msg, flush=True)
            total += 1

    print(f"\nDone. Processed {total} hero files.", flush=True)


if __name__ == "__main__":
    main()
