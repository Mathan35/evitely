"""
Rebuild all five updated wedding heroes without blur/gap fills.

Desktop and mobile are separate cover-crops from the same source art
(not mobile stretched into 16:9). Only real image pixels — full-bleed cover.
"""

from __future__ import annotations

import os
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

# style, source, desktop_focal_y, mobile_focal_y
# Desktop crops a short 16:9 band — bias toward faces/upper bodies.
# Mobile 9:16 keeps more of the standing figure.
REPLACEMENTS: list[tuple[str, str, float, float]] = [
    (
        "glasshouse",
        "South_Indian_Marriage-fab2e1fc-210f-4638-a802-323815399fae.jpg",
        0.40,
        0.42,
    ),
    (
        "eucalyptus",
        "wedding_inviation_caricature_style-12ef613d-68ba-4c8d-96c8-7f7e6da62e5a.jpg",
        0.42,
        0.46,
    ),
    (
        "black-tie",
        "Romantic_Indian_Wedding_3D_Art___Custom_Caricature-58e04969-d8ab-482d-8c3c-ccc8ab488bae.jpg",
        0.40,
        0.44,
    ),
    (
        "tropical",
        "wedding_templates-8aa54ea4-445c-41ca-9c6d-fb07ded0c152.jpg",
        0.44,
        0.48,
    ),
    (
        "vintage-botanical",
        "download__23_-1f034af3-686a-4142-871b-07a7cee5b7c7.jpg",
        0.48,
        0.58,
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


def cover(image: np.ndarray, aspect: float, focal_y: float = 0.5, focal_x: float = 0.5) -> np.ndarray:
    """Full-bleed crop — only source pixels, no padding or blur fills."""
    height, width = image.shape[:2]
    current = width / max(height, 1)
    if abs(current - aspect) < 0.008:
        return image
    if current > aspect:
        next_width = max(1, int(round(height * aspect)))
        center = int(round(width * focal_x))
        x0 = max(0, min(width - next_width, center - next_width // 2))
        return image[:, x0 : x0 + next_width]
    next_height = max(1, int(round(width / aspect)))
    center = int(round(height * focal_y))
    y0 = max(0, min(height - next_height, center - next_height // 2))
    return image[y0 : y0 + next_height]


def ibp_scale(img: np.ndarray, scale: float) -> np.ndarray:
    src_h, src_w = img.shape[:2]
    tw = max(1, int(round(src_w * scale)))
    th = max(1, int(round(src_h * scale)))
    src = img.astype(np.float32)
    hr = cv2.resize(img, (tw, th), interpolation=cv2.INTER_LANCZOS4).astype(np.float32)
    down = cv2.resize(hr, (src_w, src_h), interpolation=cv2.INTER_AREA)
    err = src - down
    err_up = cv2.resize(err, (tw, th), interpolation=cv2.INTER_LANCZOS4)
    return np.clip(hr + 0.75 * err_up, 0, 255)


def unsharp(img: np.ndarray, amount: float, sigma: float) -> np.ndarray:
    blur = cv2.GaussianBlur(img, (0, 0), sigma)
    return np.clip(img * amount + blur * (1.0 - amount), 0, 255)


def to_exact(img: np.ndarray, size: tuple[int, int]) -> np.ndarray:
    target_w, target_h = size
    h, w = img.shape[:2]
    if (w, h) == (target_w, target_h):
        return img
    if (w * 2, h * 2) == (target_w, target_h):
        hr = unsharp(ibp_scale(img, 2.0), 1.35, 0.95)
        return np.clip(hr, 0, 255).astype(np.uint8)
    scale = max(target_w / w, target_h / h)
    if scale > 1.01:
        hr = unsharp(ibp_scale(img, scale), 1.35, 0.95)
    else:
        hr = img.astype(np.float32)
    out = unsharp(cv2.resize(hr, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4), 1.15, 1.15)
    return np.clip(out, 0, 255).astype(np.uint8)


def save_jpeg(path: Path, image: np.ndarray, quality: int = 93) -> None:
    import time

    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + f".writing-{os.getpid()}.jpg")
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

    last_error: OSError | None = None
    for attempt in range(8):
        try:
            os.replace(tmp, path)
            return
        except OSError as error:
            last_error = error
            time.sleep(0.35 * (attempt + 1))
            try:
                if path.is_file():
                    path.unlink()
            except OSError:
                pass

    raise RuntimeError(f"Failed to replace {path}: {last_error}") from last_error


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

    for key, filename, desk_fy, mob_fy in REPLACEMENTS:
        source_path = ASSETS / filename
        if not source_path.is_file():
            raise FileNotFoundError(source_path)

        print(f"==> {key}")
        src = cv2.imread(str(source_path), cv2.IMREAD_COLOR)
        if src is None:
            raise RuntimeError(f"Unable to read {source_path}")

        print(f"  source {src.shape[1]}x{src.shape[0]} → Real-ESRGAN x4…")
        hr = super_resolve(src, session)
        print(f"  upscaled {hr.shape[1]}x{hr.shape[0]}")

        desktop_frame = cover(hr, 16 / 9, desk_fy)
        mobile_frame = cover(hr, 9 / 16, mob_fy)
        link_frame = cover(hr, 16 / 9, desk_fy)

        desktop_4k = to_exact(desktop_frame, DESKTOP_4K)
        mobile_4k = to_exact(mobile_frame, MOBILE_4K)
        desktop_8k = to_exact(desktop_4k, DESKTOP_8K)
        mobile_8k = to_exact(mobile_4k, MOBILE_8K)

        save_jpeg(PREVIEW / f"{key}-hero-desktop.jpg", desktop_8k)
        save_jpeg(PREVIEW / f"{key}-hero-mobile.jpg", mobile_8k)
        save_jpeg(GALLERY / f"link-{key}.jpg", to_exact(link_frame, LINK), 92)

        print(
            f"  desktop cover {desktop_frame.shape[1]}x{desktop_frame.shape[0]} → "
            f"{desktop_8k.shape[1]}x{desktop_8k.shape[0]}"
        )
        print(
            f"  mobile cover  {mobile_frame.shape[1]}x{mobile_frame.shape[0]} → "
            f"{mobile_8k.shape[1]}x{mobile_8k.shape[0]}"
        )

    print("done — five heroes rebuilt with separate desktop/mobile covers (no blur fill)")


if __name__ == "__main__":
    main()
