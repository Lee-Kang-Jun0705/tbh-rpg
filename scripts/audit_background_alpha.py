from __future__ import annotations

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
BG_ROOT = ROOT / "src/assets/bg/generated"
SIZE = (2172, 724)
MAX_STRICT_CHROMA = 0
MAX_THIN_EMPTY_COLUMNS = 0
MIN_ALPHA_PIXELS = 250_000
MIN_PLATFORM_ROWS = 18


def main() -> None:
    backdrops = sorted((BG_ROOT / "backdrops").glob("*.png"))
    grounds = sorted((BG_ROOT / "grounds").glob("*.png"))
    if len(backdrops) != 10 or grounds:
        raise SystemExit(f"BACKGROUND_COUNT_FAIL backdrops={len(backdrops)} stale_grounds={len(grounds)}")
    for path in backdrops:
        print(audit_backdrop(path))
    print("BACKGROUND_ALPHA_PASS long_themes=10 ground_layers=0")


def audit_backdrop(path: Path) -> str:
    image = Image.open(path).convert("RGBA")
    chroma = strict_chroma_count(image)
    alpha = alpha_pixels(image)
    bottom_rows = platform_rows(image)
    thin_gaps = thin_empty_column_count(image)
    top = row_visible_count(image, 0)
    ok = image.size == SIZE and chroma <= MAX_STRICT_CHROMA and alpha >= MIN_ALPHA_PIXELS
    ok = ok and bottom_rows >= MIN_PLATFORM_ROWS and thin_gaps <= MAX_THIN_EMPTY_COLUMNS
    line = (
        f"{path.name} size={image.size} strict_chroma={chroma} "
        f"alpha_pixels={alpha} platform_rows={bottom_rows} "
        f"thin_empty_columns={thin_gaps} top_contact={top}"
    )
    if not ok:
        raise SystemExit(f"BACKGROUND_ALPHA_FAIL {line}")
    return line


def strict_chroma_count(image: Image.Image) -> int:
    return sum(1 for pixel in pixels(image) if is_strict_chroma(pixel))


def alpha_pixels(image: Image.Image) -> int:
    return sum(1 for *_, alpha in pixels(image) if alpha > 0)


def platform_rows(image: Image.Image) -> int:
    height = image.size[1]
    return sum(1 for y in range(max(0, height - 180), height) if row_alpha_ratio(image, y) >= 0.72)


def thin_empty_column_count(image: Image.Image) -> int:
    width, height = image.size
    count = 0
    for x in range(width):
        empty = sum(1 for y in range(120, height - 80) if image.getpixel((x, y))[3] == 0)
        left = column_visible(image, max(0, x - 1))
        right = column_visible(image, min(width - 1, x + 1))
        count += int(empty > 360 and min(left, right) > 180)
    return count


def column_visible(image: Image.Image, x: int) -> int:
    return sum(1 for y in range(image.size[1]) if image.getpixel((x, y))[3] > 0)


def row_alpha_ratio(image: Image.Image, y: int) -> float:
    width = image.size[0]
    return row_visible_count(image, y) / width


def row_visible_count(image: Image.Image, y: int) -> int:
    return sum(1 for x in range(image.size[0]) if image.getpixel((x, y))[3] > 0)


def is_strict_chroma(pixel: tuple[int, int, int, int]) -> bool:
    red, green, blue, alpha = pixel
    return alpha > 0 and green > 170 and red < 80 and blue < 80 and green - max(red, blue) > 80


def pixels(image: Image.Image):
    getter = getattr(image, "get_flattened_data", None)
    return getter() if getter else image.getdata()


if __name__ == "__main__":
    main()
