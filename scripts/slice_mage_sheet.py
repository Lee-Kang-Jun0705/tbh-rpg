from __future__ import annotations

import json
import math
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SHEET = ROOT / "src/assets/characters/player_mage_sheet.png"
OUT = ROOT / "src/render/mageFrames.json"


def spans(values: np.ndarray) -> list[tuple[int, int]]:
    if len(values) == 0:
        return []
    result: list[tuple[int, int]] = []
    start = prev = int(values[0])
    for value in map(int, values[1:]):
        if value == prev + 1:
            prev = value
            continue
        result.append((start, prev + 1))
        start = prev = value
    result.append((start, prev + 1))
    return result


def component(mask: np.ndarray, seen: np.ndarray, x: int, y: int) -> tuple[int, int, int, int]:
    height, width = mask.shape
    queue: deque[tuple[int, int]] = deque([(x, y)])
    seen[y, x] = True
    min_x = max_x = x
    min_y = max_y = y
    while queue:
        cx, cy = queue.popleft()
        min_x, max_x = min(min_x, cx), max(max_x, cx)
        min_y, max_y = min(min_y, cy), max(max_y, cy)
        for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
            if 0 <= nx < width and 0 <= ny < height and mask[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                queue.append((nx, ny))
    return (min_x, min_y, max_x + 1, max_y + 1)


def components(mask: np.ndarray) -> list[tuple[int, int, int, int]]:
    seen = np.zeros(mask.shape, dtype=bool)
    found: list[tuple[int, int, int, int]] = []
    for y, x in zip(*np.where(mask)):
        if not seen[y, x]:
            found.append(component(mask, seen, int(x), int(y)))
    return [box for box in found if (box[2] - box[0]) * (box[3] - box[1]) > 20]


def row_width(mask: np.ndarray, y0: int, y1: int) -> int:
    cols = np.where(mask[y0:y1].any(axis=0))[0]
    return 0 if len(cols) == 0 else int(cols.max() - cols.min() + 1)


def infer_cell_width(mask: np.ndarray, row_spans: list[tuple[int, int]]) -> int:
    widths = [box[2] - box[0] for box in components(mask)]
    widths += [row_width(mask, y0, y1) for y0, y1 in row_spans]
    gcd = 0
    for width in widths:
        gcd = math.gcd(gcd, int(width))
    return gcd if 16 <= gcd <= 64 else 32


def alpha_bbox(mask: np.ndarray, x0: int, y0: int, x1: int, y1: int) -> dict[str, int]:
    local = mask[y0:y1, x0:x1]
    ys, xs = np.where(local)
    if len(xs) == 0:
        return {"x": x0, "y": y0, "w": 0, "h": 0}
    return {"x": x0 + int(xs.min()), "y": y0 + int(ys.min()), "w": int(xs.max() - xs.min() + 1), "h": int(ys.max() - ys.min() + 1)}


def frame(row: int, col: int, x0: int, y0: int, x1: int, y1: int, mask: np.ndarray) -> dict[str, object]:
    return {
        "id": f"r{row}c{col}",
        "row": row,
        "col": col,
        "cell": {"x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0},
        "bbox": alpha_bbox(mask, x0, y0, x1, y1),
    }


def build_frames(mask: np.ndarray, row_spans: list[tuple[int, int]], cell_w: int) -> list[dict[str, object]]:
    frames: list[dict[str, object]] = []
    for row, (y0, y1) in enumerate(row_spans):
        count = max(1, round(row_width(mask, y0, y1) / cell_w))
        for col in range(count):
            frames.append(frame(row, col, col * cell_w, y0, (col + 1) * cell_w, y1, mask))
    return frames


def sequences() -> dict[str, list[str]]:
    return {
        "idle": ["r1c0", "r1c1"],
        "walk": [f"r6c{i}" for i in range(10)],
        "attack": ["r5c3", "r5c4", "r5c5"],
        "hit": ["r1c3"],
    }


def build_data(image: Image.Image) -> dict[str, object]:
    mask = np.array(image.convert("RGBA"))[:, :, 3] > 10
    row_spans = spans(np.where(mask.any(axis=1))[0])
    cell_w = infer_cell_width(mask, row_spans)
    frames = build_frames(mask, row_spans, cell_w)
    rows = [{"index": i, "y": y0, "h": y1 - y0, "frames": row_width(mask, y0, y1) // cell_w} for i, (y0, y1) in enumerate(row_spans)]
    return {"sheet": {"w": image.width, "h": image.height, "cellW": cell_w}, "rows": rows, "frames": frames, "sequences": sequences()}


def main() -> None:
    data = build_data(Image.open(SHEET))
    OUT.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    rows = ", ".join(f"r{row['index']}:{row['frames']}" for row in data["rows"])
    print(f"wrote {OUT} rows={rows} frames={len(data['frames'])}")


if __name__ == "__main__":
    main()
