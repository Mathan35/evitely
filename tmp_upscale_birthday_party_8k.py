"""Upscale birthday + party blank cards and heroes to 8K with IBP sharpening."""

from __future__ import annotations

import shutil
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
STAGING = ROOT / "storage/app/tmp-bp-8k"
IBP_ITERS = 14
Image.MAX_IMAGE_PIXELS = None


def ibp_scale(img: np.ndarray, scale: int) -> np.ndarray:
    src_h, src_w = img.shape[:2]
    tw, th = src_w * scale, src_h * scale
    src = img.astype(np.float32)
    hr = cv2.resize(img, (tw, th), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    for _ in range(IBP_ITERS):
        down = cv2.resize(hr, (src_w, src_h), interpolation=cv2.INTER_AREA)
        err = src - down
        err_up = cv2.resize(err, (tw, th), interpolation=cv2.INTER_LANCZOS4)
        hr = np.clip(hr + 0.85 * err_up, 0, 255)
    return hr


def unsharp(img: np.ndarray, amount: float, sigma: float) -> np.ndarray:
    blur = cv2.GaussianBlur(img, (0, 0), sigma)
    return np.clip(img * amount + blur * (1.0 - amount), 0, 255)


def enhance_to_long_edge(img: np.ndarray, long_edge: int) -> np.ndarray:
    h, w = img.shape[:2]
    # 4× IBP then fit long edge
    hr = ibp_scale(img, 4)
    hr = unsharp(hr, 1.5, 1.05)
    hh, ww = hr.shape[:2]
    scale = long_edge / max(hh, ww)
    tw = max(1, int(round(ww * scale)))
    th = max(1, int(round(hh * scale)))
    out = cv2.resize(hr, (tw, th), interpolation=cv2.INTER_LANCZOS4)
    out = unsharp(out, 1.2, 1.3)
    return np.clip(out, 0, 255).astype(np.uint8)


def save_webp(path: Path, bgr: np.ndarray, quality: int = 93) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ok, encoded = cv2.imencode(".webp", bgr, [cv2.IMWRITE_WEBP_QUALITY, quality])
    if not ok:
        raise RuntimeError(f"webp encode failed: {path}")
    path.write_bytes(encoded.tobytes())


def save_jpeg_bgr(path: Path, bgr: np.ndarray, quality: int = 95) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ok, encoded = cv2.imencode(
        ".jpg",
        bgr,
        [int(cv2.IMWRITE_JPEG_QUALITY), quality, int(cv2.IMWRITE_JPEG_OPTIMIZE), 1],
    )
    if not ok:
        raise RuntimeError(f"jpeg encode failed: {path}")
    path.write_bytes(encoded.tobytes())


def install(staged: Path, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err: Exception | None = None
    for attempt in range(8):
        try:
            tmp = dest.with_suffix(dest.suffix + f".new{attempt}")
            shutil.copy2(staged, tmp)
            tmp.replace(dest)
            return
        except OSError as err:
            last_err = err
            time.sleep(0.3 * (attempt + 1))
    raise RuntimeError(f"Unable to install {dest}: {last_err}")


def fit_size(bgr: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    return cv2.resize(bgr, size, interpolation=cv2.INTER_AREA)


def process_blank_cards(occasion: str) -> None:
    blank_dir = ROOT / "public/images/gallery" / occasion / "blank"
    super_dir = ROOT / "public/images/gallery" / occasion / "super-res"
    stage = STAGING / occasion / "cards"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    super_dir.mkdir(parents=True, exist_ok=True)

    sources = sorted(blank_dir.glob("card-*-mobile.jpg"))
    print(f"\n=== {occasion} cards ({len(sources)}) ===")

    for source in sources:
        key = source.stem.removeprefix("card-").removesuffix("-mobile")
        img = cv2.imread(str(source), cv2.IMREAD_COLOR)
        if img is None:
            raise RuntimeError(f"unreadable {source}")

        eight = enhance_to_long_edge(img, 8192)
        two = enhance_to_long_edge(img, 4096)

        # Prefer area-downsample of 8K master for the 2x slot so detail matches.
        two = fit_size(eight, (max(1, eight.shape[1] // 2), max(1, eight.shape[0] // 2)))
        two = unsharp(two.astype(np.float32), 1.15, 1.1).astype(np.uint8)

        h8, w8 = eight.shape[:2]
        # Mobile blank = full 8K master (same aspect)
        mobile = eight
        desktop = cv2.rotate(eight, cv2.ROTATE_90_CLOCKWISE) if h8 >= w8 else eight
        # If original was portrait, desktop should be landscape swap of mobile dims
        if h8 >= w8:
            desktop = fit_size(eight, (h8, w8))
        else:
            desktop = fit_size(eight, (w8, h8))

        side = min(w8, h8)
        x0 = (w8 - side) // 2
        y0 = (h8 - side) // 2
        square = eight[y0 : y0 + side, x0 : x0 + side]
        square = fit_size(square, (2048, 2048))

        webp_2x = stage / f"card-{key}-2x.webp"
        webp_8k = stage / f"card-{key}-8k.webp"
        jpg_m = stage / f"card-{key}-mobile.jpg"
        jpg_d = stage / f"card-{key}-desktop.jpg"
        jpg_s = stage / f"card-{key}.jpg"

        save_webp(webp_2x, two)
        save_webp(webp_8k, eight)
        save_jpeg_bgr(jpg_m, mobile)
        save_jpeg_bgr(jpg_d, desktop)
        save_jpeg_bgr(jpg_s, square)

        install(webp_2x, super_dir / f"card-{key}-2x.webp")
        install(webp_8k, super_dir / f"card-{key}-8k.webp")
        install(jpg_m, blank_dir / f"card-{key}-mobile.jpg")
        install(jpg_d, blank_dir / f"card-{key}-desktop.jpg")
        install(jpg_s, blank_dir / f"card-{key}.jpg")

        print(
            f"  {key}: {img.shape[1]}x{img.shape[0]} -> "
            f"8k {eight.shape[1]}x{eight.shape[0]} / 2x {two.shape[1]}x{two.shape[0]}"
        )


def process_heroes(occasion: str) -> None:
    prev = ROOT / "public/images/gallery/previews" / occasion
    gallery = ROOT / "public/images/gallery" / occasion
    stage = STAGING / occasion / "heroes"
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)

    heroes = sorted(prev.glob("*-hero-*.jpg"))
    print(f"\n=== {occasion} heroes ({len(heroes)}) ===")

    for path in heroes:
        img = cv2.imread(str(path), cv2.IMREAD_COLOR)
        if img is None:
            raise RuntimeError(f"unreadable {path}")

        # Already ~4K → push to 8K long edge
        out = enhance_to_long_edge(img, 7680)
        staged = stage / path.name
        save_jpeg_bgr(staged, out, quality=92)
        install(staged, path)
        print(f"  {path.name}: {img.shape[1]}x{img.shape[0]} -> {out.shape[1]}x{out.shape[0]} ({staged.stat().st_size // 1024}kb)")

        if path.name.endswith("-hero-desktop.jpg"):
            key = path.name.removesuffix("-hero-desktop.jpg")
            # Party uses link-{key}.jpg; birthday uses birthday-link-{stem}.jpg
            if occasion == "party":
                link = gallery / f"link-{key}.jpg"
                if link.exists() or True:
                    install(staged, link)
            elif occasion == "birthday":
                stem = "gold-leaf" if key == "gold-leaf-40" else key
                link = gallery / f"birthday-link-{stem}.jpg"
                if link.exists():
                    # Keep gallery link at sharp 4K desktop crop of 8K
                    link_img = fit_size(out, (3840, 2160))
                    link_stage = stage / f"link-{stem}.jpg"
                    save_jpeg_bgr(link_stage, link_img, quality=92)
                    install(link_stage, link)


if __name__ == "__main__":
    STAGING.mkdir(parents=True, exist_ok=True)
    for occ in ("birthday", "party"):
        process_blank_cards(occ)
        process_heroes(occ)
    print("\nDone.")
