"""
Replace wedding heroes #2 (eucalyptus) and #3 (black-tie) with new caricature art.

- Archives the current heroes as *-indian-hero-* when *-classic-* already exists,
  so every prior BG stays in the hero library glob.
- Mobile (9:16) and desktop (16:9) are separate cover-crops from source art
  (never stretch/pad mobile into desktop). No blur fills.
- Exact 4K then 2× IBP → 8K peers matching live hero resolution.
"""

from __future__ import annotations

import os
import shutil
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parents[1]
ASSETS = Path(r"C:\Users\Abcom\.cursor\projects\c-Users-Abcom-Sites-wedding-invitation\assets")
PREVIEW = ROOT / "public" / "images" / "gallery" / "previews" / "wedding"
GALLERY = ROOT / "public" / "images" / "gallery" / "wedding"
MODEL = ROOT / "storage" / "models" / "real_esrgan_general_x4v3.onnx"

DESKTOP_4K = (3840, 2160)
MOBILE_4K = (2160, 3840)
DESKTOP_8K = (7680, 4320)
MOBILE_8K = (4320, 7680)
LINK = (1920, 1080)

SCALE = 4
TILE = 128
STRIDE = 96
PADDING = 16

# (style_key, source filename, focal_y for mobile cover)
REPLACEMENTS: list[tuple[str, str, float]] = [
    (
        "eucalyptus",
        "wedding_inviation_caricature_style-12ef613d-68ba-4c8d-96c8-7f7e6da62e5a.jpg",
        0.46,
    ),
    (
        "black-tie",
        "Romantic_Indian_Wedding_3D_Art___Custom_Caricature-58e04969-d8ab-482d-8c3c-ccc8ab488bae.jpg",
        0.44,
    ),
]


def tile_positions(length: int) -> list[int]:
    final = length - TILE
    positions = list(range(0, max(final, 0) + 1, STRIDE))
    if not positions:
        return [0]
    if positions[-1] != final and final >= 0:
        positions.append(final)
    return positions


def super_resolve(image: np.ndarray, session: ort.InferenceSession) -> np.ndarray:
    image_height, image_width = image.shape[:2]
    padded = cv2.copyMakeBorder(
        image, PADDING, PADDING, PADDING, PADDING, cv2.BORDER_REFLECT_101
    )
    height, width = padded.shape[:2]
    input_name = session.get_inputs()[0].name
    output_name = session.get_outputs()[0].name
    accumulator = np.zeros((height * SCALE, width * SCALE, 3), dtype=np.float32)
    weights = np.zeros((height * SCALE, width * SCALE, 1), dtype=np.float32)
    window = cv2.createHanningWindow((TILE * SCALE, TILE * SCALE), cv2.CV_32F)

    for y in tile_positions(height):
        for x in tile_positions(width):
            tile = padded[y : y + TILE, x : x + TILE]
            if tile.shape[0] != TILE or tile.shape[1] != TILE:
                continue
            tensor = tile[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255.0
            result = session.run([output_name], {input_name: tensor})[0][0]
            result = result.transpose(1, 2, 0)[:, :, ::-1]
            y0, x0 = y * SCALE, x * SCALE
            accumulator[y0 : y0 + TILE * SCALE, x0 : x0 + TILE * SCALE] += result * window[:, :, None]
            weights[y0 : y0 + TILE * SCALE, x0 : x0 + TILE * SCALE] += window[:, :, None]

    result = np.clip(accumulator / np.maximum(weights, 1e-6), 0, 1)
    y0, x0 = PADDING * SCALE, PADDING * SCALE
    return (result[y0 : y0 + image_height * SCALE, x0 : x0 + image_width * SCALE] * 255).round().astype(
        np.uint8
    )


def cover(image: np.ndarray, aspect: float, focal_y: float = 0.5) -> np.ndarray:
    height, width = image.shape[:2]
    current = width / max(height, 1)
    if current > aspect:
        next_width = max(1, int(round(height * aspect)))
        x0 = max(0, (width - next_width) // 2)
        return image[:, x0 : x0 + next_width]
    next_height = max(1, int(round(width / aspect)))
    center = int(round(height * focal_y))
    y0 = max(0, min(height - next_height, center - next_height // 2))
    return image[y0 : y0 + next_height]


def fit_fill(image: np.ndarray, aspect: float) -> np.ndarray:
    """
    Keep the full subject (nothing hidden). Fill letterbox regions with
    blurred edge extensions so the frame has no empty gaps.
    """
    height, width = image.shape[:2]
    current = width / max(height, 1)
    if abs(current - aspect) < 0.012:
        return image

    if current > aspect:
        # Wider than target — extend top/bottom.
        next_height = max(height, int(round(width / aspect)))
        pad = next_height - height
        top = pad // 2
        bottom = pad - top
        edge = max(8, height // 10)
        top_fill = cv2.resize(image[:edge, :], (width, top), interpolation=cv2.INTER_LINEAR) if top else None
        bot_fill = (
            cv2.resize(image[height - edge :, :], (width, bottom), interpolation=cv2.INTER_LINEAR)
            if bottom
            else None
        )
        canvas = np.zeros((next_height, width, 3), dtype=np.uint8)
        if top_fill is not None:
            canvas[:top] = cv2.GaussianBlur(top_fill, (0, 0), sigmaX=18)
        canvas[top : top + height] = image
        if bot_fill is not None:
            canvas[top + height :] = cv2.GaussianBlur(bot_fill, (0, 0), sigmaX=18)
        return canvas

    # Taller than target — extend left/right (portrait → desktop).
    next_width = max(width, int(round(height * aspect)))
    pad = next_width - width
    left = pad // 2
    right = pad - left
    edge = max(8, width // 10)
    left_fill = cv2.resize(image[:, :edge], (left, height), interpolation=cv2.INTER_LINEAR) if left else None
    right_fill = (
        cv2.resize(image[:, width - edge :], (right, height), interpolation=cv2.INTER_LINEAR)
        if right
        else None
    )
    canvas = np.zeros((height, next_width, 3), dtype=np.uint8)
    if left_fill is not None:
        canvas[:, :left] = cv2.GaussianBlur(left_fill, (0, 0), sigmaX=18)
    canvas[:, left : left + width] = image
    if right_fill is not None:
        canvas[:, left + width :] = cv2.GaussianBlur(right_fill, (0, 0), sigmaX=18)
    return canvas


def ibp_scale(img: np.ndarray, scale: float) -> np.ndarray:
    src_h, src_w = img.shape[:2]
    tw = max(1, int(round(src_w * scale)))
    th = max(1, int(round(src_h * scale)))
    src = img.astype(np.float32)
    hr = cv2.resize(img, (tw, th), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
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


def save_jpeg(path: Path, image: np.ndarray, quality: int = 93) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".writing.jpg")
    params = [
        int(cv2.IMWRITE_JPEG_QUALITY),
        quality,
        int(cv2.IMWRITE_JPEG_OPTIMIZE),
        1,
        int(cv2.IMWRITE_JPEG_PROGRESSIVE),
        1,
    ]
    if not cv2.imwrite(str(tmp), image, params):
        raise RuntimeError(f"Failed to write {tmp}")
    if tmp.stat().st_size > 9_500_000:
        params[1] = 88
        if not cv2.imwrite(str(tmp), image, params):
            raise RuntimeError(f"Failed to rewrite {tmp}")
    os.replace(tmp, path)


def archive_existing(key: str) -> None:
    for device in ("desktop", "mobile"):
        src = PREVIEW / f"{key}-hero-{device}.jpg"
        if not src.is_file():
            continue
        classic = PREVIEW / f"{key}-classic-hero-{device}.jpg"
        dest = classic if not classic.is_file() else PREVIEW / f"{key}-indian-hero-{device}.jpg"
        if dest.is_file():
            print(f"  archive exists, skip {dest.name}")
            continue
        shutil.copy2(src, dest)
        print(f"  archived {src.name} -> {dest.name}")


def main() -> None:
    if not MODEL.is_file():
        raise FileNotFoundError(MODEL)

    session_options = ort.SessionOptions()
    session_options.intra_op_num_threads = 4
    session_options.inter_op_num_threads = 1
    session_options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    session = ort.InferenceSession(
        str(MODEL), sess_options=session_options, providers=["CPUExecutionProvider"]
    )

    for key, filename, focal_y in REPLACEMENTS:
        source_path = ASSETS / filename
        if not source_path.is_file():
            raise FileNotFoundError(source_path)

        print(f"==> {key}")
        archive_existing(key)

        src = cv2.imread(str(source_path), cv2.IMREAD_COLOR)
        if src is None:
            raise RuntimeError(f"Unable to read {source_path}")

        print(f"  source {src.shape[1]}x{src.shape[0]} → Real-ESRGAN x4…")
        hr = super_resolve(src, session)
        print(f"  upscaled {hr.shape[1]}x{hr.shape[0]}")

        # Separate cover crops — desktop is not a padded mobile frame.
        mobile_frame = cover(hr, 9 / 16, focal_y)
        desktop_frame = cover(hr, 16 / 9, max(0.35, focal_y - 0.04))
        link_frame = desktop_frame

        desktop_4k = to_exact(desktop_frame, DESKTOP_4K)
        mobile_4k = to_exact(mobile_frame, MOBILE_4K)
        desktop_8k = to_exact(desktop_4k, DESKTOP_8K)
        mobile_8k = to_exact(mobile_4k, MOBILE_8K)

        save_jpeg(PREVIEW / f"{key}-hero-desktop.jpg", desktop_8k)
        save_jpeg(PREVIEW / f"{key}-hero-mobile.jpg", mobile_8k)
        save_jpeg(GALLERY / f"link-{key}.jpg", to_exact(link_frame, LINK), 92)

        print(
            f"  wrote 4K→8K desktop {desktop_8k.shape[1]}x{desktop_8k.shape[0]}, "
            f"mobile {mobile_8k.shape[1]}x{mobile_8k.shape[0]}"
        )

    print("done — eucalyptus + black-tie heroes replaced; priors kept in library")


if __name__ == "__main__":
    main()
