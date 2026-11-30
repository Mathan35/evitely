"""Fast finish: 4K→8K heroes via LANCZOS; tiny party blanks via IBP."""

from __future__ import annotations

import shutil
import time
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent
STAGING = ROOT / "storage/app/tmp-bp-fast"
IBP_ITERS = 8


def log(msg: str) -> None:
    print(msg, flush=True)


def unsharp(img: np.ndarray, amount: float, sigma: float) -> np.ndarray:
    blur = cv2.GaussianBlur(img, (0, 0), sigma)
    return np.clip(img * amount + blur * (1.0 - amount), 0, 255)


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


def upscale_hero(img: np.ndarray, long_edge: int = 7680) -> np.ndarray:
    """Fast path for already-sharp ~4K heroes."""
    h, w = img.shape[:2]
    if max(h, w) >= long_edge * 0.95:
        return img
    s = long_edge / max(h, w)
    tw, th = max(1, int(round(w * s))), max(1, int(round(h * s)))
    out = cv2.resize(img, (tw, th), interpolation=cv2.INTER_LANCZOS4)
    out = unsharp(out.astype(np.float32), 1.25, 1.15)
    return np.clip(out, 0, 255).astype(np.uint8)


def upscale_blank(img: np.ndarray, long_edge: int = 8192) -> np.ndarray:
    """IBP path for low-res invitation blanks."""
    h, w = img.shape[:2]
    if max(h, w) >= long_edge * 0.95:
        return img
    scale = 4 if max(h, w) < 1800 else 2
    hr = ibp_scale(img, scale)
    hr = unsharp(hr, 1.45, 1.05)
    hh, ww = hr.shape[:2]
    s = long_edge / max(hh, ww)
    tw, th = max(1, int(round(ww * s))), max(1, int(round(hh * s)))
    out = cv2.resize(hr, (tw, th), interpolation=cv2.INTER_LANCZOS4)
    out = unsharp(out.astype(np.float32), 1.18, 1.25)
    return np.clip(out, 0, 255).astype(np.uint8)


def save_webp(path: Path, bgr: np.ndarray, quality: int = 93) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ok, encoded = cv2.imencode(".webp", bgr, [cv2.IMWRITE_WEBP_QUALITY, quality])
    if not ok:
        raise RuntimeError(path)
    path.write_bytes(encoded.tobytes())


def save_jpeg(path: Path, bgr: np.ndarray, quality: int = 92) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    ok, encoded = cv2.imencode(
        ".jpg", bgr, [int(cv2.IMWRITE_JPEG_QUALITY), quality, int(cv2.IMWRITE_JPEG_OPTIMIZE), 1]
    )
    if not ok:
        raise RuntimeError(path)
    path.write_bytes(encoded.tobytes())


def install(staged: Path, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    last = None
    for attempt in range(8):
        try:
            tmp = dest.with_suffix(dest.suffix + f".n{attempt}")
            shutil.copy2(staged, tmp)
            tmp.replace(dest)
            return
        except OSError as err:
            last = err
            time.sleep(0.2 * (attempt + 1))
    raise RuntimeError(f"{dest}: {last}")


def fit(bgr: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    return cv2.resize(bgr, size, interpolation=cv2.INTER_AREA)


def process_heroes(occasion: str) -> None:
    prev = ROOT / "public/images/gallery/previews" / occasion
    gallery = ROOT / "public/images/gallery" / occasion
    stage = STAGING / occasion / "heroes"
    stage.mkdir(parents=True, exist_ok=True)
    heroes = sorted(prev.glob("*-hero-*.jpg"))
    log(f"\n=== {occasion} heroes ({len(heroes)}) ===")
    for path in heroes:
        img = cv2.imread(str(path), cv2.IMREAD_COLOR)
        if img is None:
            raise RuntimeError(path)
        if max(img.shape[:2]) >= 7000:
            log(f"  {path.name}: skip")
            continue
        out = upscale_hero(img, 7680)
        staged = stage / path.name
        save_jpeg(staged, out)
        install(staged, path)
        log(f"  {path.name}: {img.shape[1]}x{img.shape[0]} -> {out.shape[1]}x{out.shape[0]}")
        if path.name.endswith("-hero-desktop.jpg"):
            key = path.name.removesuffix("-hero-desktop.jpg")
            if occasion == "party":
                install(staged, gallery / f"link-{key}.jpg")
            else:
                stem = "gold-leaf" if key == "gold-leaf-40" else key
                link = gallery / f"birthday-link-{stem}.jpg"
                if link.exists():
                    ls = stage / f"link-{stem}.jpg"
                    save_jpeg(ls, fit(out, (3840, 2160)))
                    install(ls, link)


def process_party_blanks() -> None:
    blank_dir = ROOT / "public/images/gallery/party/blank"
    super_dir = ROOT / "public/images/gallery/party/super-res"
    stage = STAGING / "party/cards"
    stage.mkdir(parents=True, exist_ok=True)
    super_dir.mkdir(parents=True, exist_ok=True)
    sources = sorted(blank_dir.glob("card-*-mobile.jpg"))
    log(f"\n=== party cards ({len(sources)}) ===")
    for source in sources:
        key = source.stem.removeprefix("card-").removesuffix("-mobile")
        eight_dest = super_dir / f"card-{key}-8k.webp"
        img = cv2.imread(str(source), cv2.IMREAD_COLOR)
        if img is None:
            raise RuntimeError(source)
        if max(img.shape[:2]) >= 7800 and eight_dest.is_file():
            log(f"  {key}: skip")
            continue
        eight = upscale_blank(img, 8192)
        two = fit(eight, (max(1, eight.shape[1] // 2), max(1, eight.shape[0] // 2)))
        two = unsharp(two.astype(np.float32), 1.15, 1.1).astype(np.uint8)
        h8, w8 = eight.shape[:2]
        desktop = fit(eight, (h8, w8) if h8 >= w8 else (w8, h8))
        side = min(w8, h8)
        x0, y0 = (w8 - side) // 2, (h8 - side) // 2
        square = fit(eight[y0 : y0 + side, x0 : x0 + side], (2048, 2048))

        w2, w8p = stage / f"card-{key}-2x.webp", stage / f"card-{key}-8k.webp"
        jm, jd, js = stage / f"card-{key}-mobile.jpg", stage / f"card-{key}-desktop.jpg", stage / f"card-{key}.jpg"
        save_webp(w2, two)
        save_webp(w8p, eight)
        save_jpeg(jm, eight)
        save_jpeg(jd, desktop)
        save_jpeg(js, square)
        install(w2, super_dir / f"card-{key}-2x.webp")
        install(w8p, eight_dest)
        install(jm, blank_dir / f"card-{key}-mobile.jpg")
        install(jd, blank_dir / f"card-{key}-desktop.jpg")
        install(js, blank_dir / f"card-{key}.jpg")
        log(f"  {key}: {img.shape[1]}x{img.shape[0]} -> {eight.shape[1]}x{eight.shape[0]}")


if __name__ == "__main__":
    STAGING.mkdir(parents=True, exist_ok=True)
    process_heroes("birthday")
    process_party_blanks()
    process_heroes("party")
    log("\nDone.")
