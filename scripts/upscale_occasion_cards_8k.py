"""
Real-ESRGAN 8K / 2x WebP masters for invitation blank cards (any occasion).

Reads:  public/images/gallery/{occasion}/blank/card-*-mobile.jpg
Writes: public/images/gallery/{occasion}/super-res/card-{key}-2x.webp
        public/images/gallery/{occasion}/super-res/card-{key}-8k.webp
"""

from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parents[1]
MODEL_URL = "https://huggingface.co/microsoft/dml-ai-hub-models/resolve/main/real_esrgan_general_x4v3/real_esrgan_general_x4v3.onnx"
SCALE = 4
TILE = 128
STRIDE = 96
PADDING = 16

OCCASIONS = [
    "wedding",
    "birthday",
    "baby-shower",
    "graduation",
    "party",
    "bridal-shower",
    "corporate",
    "housewarming",
    "custom",
]


def tile_positions(length: int) -> list[int]:
    final = length - TILE
    positions = list(range(0, final + 1, STRIDE))
    if positions[-1] != final:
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


def save_webp(path: Path, image: np.ndarray) -> None:
    ok, encoded = cv2.imencode(".webp", image, [cv2.IMWRITE_WEBP_QUALITY, 93])
    if not ok:
        raise RuntimeError(f"Unable to encode WebP image: {path}")
    path.write_bytes(encoded.tobytes())


def source_glob(occasion: str) -> tuple[Path, str]:
    """Return (dir, glob) for mobile blank sources."""
    if occasion == "birthday":
        # Birthday blanks live beside named birthday-card-*.jpg sources too.
        blank = ROOT / "public" / "images" / "gallery" / "birthday" / "blank"
        if blank.is_dir() and any(blank.glob("card-*-mobile.jpg")):
            return blank, "card-*-mobile.jpg"
        return ROOT / "public" / "images" / "gallery" / "birthday", "birthday-card-*.jpg"
    if occasion == "custom":
        # Custom cards sit at gallery/custom/card-*.jpg (no blank/ folder).
        return ROOT / "public" / "images" / "gallery" / "custom", "card-*.jpg"
    return ROOT / "public" / "images" / "gallery" / occasion / "blank", "card-*-mobile.jpg"


def key_from_source(occasion: str, source: Path) -> str:
    stem = source.stem
    if occasion == "birthday" and stem.startswith("birthday-card-"):
        return stem.removeprefix("birthday-card-")
    if occasion == "custom":
        return stem.removeprefix("card-")
    return stem.removeprefix("card-").removesuffix("-mobile")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True, help=f"ONNX model ({MODEL_URL})")
    parser.add_argument("--overwrite", action="store_true")
    parser.add_argument("--occasion", action="append", choices=OCCASIONS)
    args = parser.parse_args()

    if not args.model.is_file():
        raise FileNotFoundError(f"ONNX model not found: {args.model}")

    session_options = ort.SessionOptions()
    session_options.intra_op_num_threads = 4
    session_options.inter_op_num_threads = 1
    session_options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    session = ort.InferenceSession(
        str(args.model), sess_options=session_options, providers=["CPUExecutionProvider"]
    )

    occasions = args.occasion or OCCASIONS
    for occasion in occasions:
        source_dir, pattern = source_glob(occasion)
        sources = sorted(source_dir.glob(pattern))
        if not sources:
            print(f"{occasion}: no sources in {source_dir}")
            continue

        output_dir = ROOT / "public" / "images" / "gallery" / occasion / "super-res"
        output_dir.mkdir(parents=True, exist_ok=True)
        print(f"\n=== {occasion} ({len(sources)} cards) ===", flush=True)

        for source in sources:
            image = cv2.imread(str(source), cv2.IMREAD_COLOR)
            if image is None:
                raise RuntimeError(f"Unable to read {source}")

            key = key_from_source(occasion, source)
            if occasion == "birthday" and source.name.startswith("birthday-card-"):
                two_x_path = output_dir / f"birthday-card-{key}-2x.webp"
                eight_k_path = output_dir / f"birthday-card-{key}-8k.webp"
            else:
                two_x_path = output_dir / f"card-{key}-2x.webp"
                eight_k_path = output_dir / f"card-{key}-8k.webp"

            if not args.overwrite and two_x_path.is_file() and eight_k_path.is_file():
                print(f"{key}: variants already exist", flush=True)
                continue

            # Cap very large blanks (already ~4K) — Real-ESRGAN 4× then area to 2× / Lanczos to 8× of source.
            work = image
            max_edge = max(work.shape[0], work.shape[1])
            if max_edge > 1600:
                # Downscale for model speed, then target from original dims.
                scale_in = 1400 / max_edge
                work = cv2.resize(
                    work,
                    (max(1, int(work.shape[1] * scale_in)), max(1, int(work.shape[0] * scale_in))),
                    interpolation=cv2.INTER_AREA,
                )

            enhanced = super_resolve(work, session)

            def sized(mult: int, max_long: int) -> tuple[int, int]:
                tw = image.shape[1] * mult
                th = image.shape[0] * mult
                long = max(tw, th)
                if long > max_long:
                    s = max_long / long
                    tw = max(1, int(round(tw * s)))
                    th = max(1, int(round(th * s)))
                return tw, th

            two_x = cv2.resize(enhanced, sized(2, 8192), interpolation=cv2.INTER_LANCZOS4)
            eight_k = cv2.resize(enhanced, sized(8, 8192), interpolation=cv2.INTER_LANCZOS4)
            save_webp(two_x_path, two_x)
            save_webp(eight_k_path, eight_k)
            print(
                f"{key}: {image.shape[1]}x{image.shape[0]} -> {eight_k.shape[1]}x{eight_k.shape[0]}",
                flush=True,
            )


if __name__ == "__main__":
    main()
