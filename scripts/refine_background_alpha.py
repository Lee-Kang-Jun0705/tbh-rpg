from __future__ import annotations

from collections import deque
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
BG_ROOT = ROOT / "src/assets/bg/generated"
SHOT_ROOT = ROOT / "screenshots"
THEME_ROOT = ROOT / "src/assets/bg/themes"
CHROMA_ROOT = BG_ROOT / "chroma"
BACKDROP_ROOT = BG_ROOT / "backdrops"
SIZE = (2172, 724)
EDGE_RADIUS = 1


def main() -> None:
    SHOT_ROOT.mkdir(exist_ok=True)
    BACKDROP_ROOT.mkdir(parents=True, exist_ok=True)
    THEME_ROOT.mkdir(parents=True, exist_ok=True)
    images = []
    for path in sorted(CHROMA_ROOT.glob("*.png")):
        refined = refine_background(Image.open(path).convert("RGBA"))
        write_png(BACKDROP_ROOT / path.name, refined)
        write_png(THEME_ROOT / path.name, refined)
        images.append((path.stem, refined))
    save_contact_sheet(images)


def refine_background(image: Image.Image) -> Image.Image:
    if image.size != SIZE:
        raise SystemExit(f"IMAGE2_LONG_REFINE_SIZE_FAIL size={image.size}")
    mask = chroma_clear_mask(image)
    return apply_alpha_cleanup(image, expand_edge_mask(image, mask))


def chroma_clear_mask(image: Image.Image) -> bytearray:
    width, height = image.size
    mask = bytearray(width * height)
    seen = bytearray(width * height)
    queue = deque(border_chroma_points(image))
    while queue:
        x, y = queue.popleft()
        index = y * width + x
        if seen[index] or not is_chroma_key(image.getpixel((x, y))):
            continue
        seen[index] = mask[index] = 1
        queue.extend(neighbors(x, y, width, height))
    mask = remove_large_chroma_islands(image, mask, seen)
    return remove_strict_chroma_pixels(image, mask)


def remove_strict_chroma_pixels(image: Image.Image, mask: bytearray) -> bytearray:
    width, height = image.size
    for y in range(height):
        for x in range(width):
            if is_strict_chroma(image.getpixel((x, y))):
                mask[y * width + x] = 1
    return mask


def remove_large_chroma_islands(image: Image.Image, mask: bytearray, seen: bytearray) -> bytearray:
    width, height = image.size
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if seen[index] or not is_chroma_key(image.getpixel((x, y))):
                continue
            component = collect_component(image, seen, x, y)
            if len(component) >= 96:
                for item in component:
                    mask[item] = 1
    return mask


def collect_component(image: Image.Image, seen: bytearray, start_x: int, start_y: int) -> list[int]:
    width, height = image.size
    queue, component = deque([(start_x, start_y)]), []
    while queue:
        x, y = queue.popleft()
        index = y * width + x
        if seen[index] or not is_chroma_key(image.getpixel((x, y))):
            continue
        seen[index] = 1
        component.append(index)
        queue.extend(neighbors(x, y, width, height))
    return component


def expand_edge_mask(image: Image.Image, mask: bytearray) -> bytearray:
    width, height = image.size
    expanded = bytearray(mask)
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if mask[index] or not is_green_fringe(image.getpixel((x, y))):
                continue
            expanded[index] = int(touches_clear(mask, x, y, width, height))
    return expanded


def touches_clear(mask: bytearray, x: int, y: int, width: int, height: int) -> bool:
    for yy in range(max(0, y - EDGE_RADIUS), min(height, y + EDGE_RADIUS + 1)):
        for xx in range(max(0, x - EDGE_RADIUS), min(width, x + EDGE_RADIUS + 1)):
            if mask[yy * width + xx]:
                return True
    return False


def apply_alpha_cleanup(image: Image.Image, mask: bytearray) -> Image.Image:
    data = []
    for index, pixel in enumerate(pixels(image)):
        data.append((0, 0, 0, 0) if mask[index] else solid_pixel(pixel))
    image.putdata(data)
    return image


def solid_pixel(pixel: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    red, green, blue, alpha = pixel
    return (red, green, blue, 255 if alpha > 0 else 0)


def border_chroma_points(image: Image.Image) -> list[tuple[int, int]]:
    width, height = image.size
    top_bottom = [(x, 0) for x in range(width)] + [(x, height - 1) for x in range(width)]
    left_right = [(0, y) for y in range(height)] + [(width - 1, y) for y in range(height)]
    return top_bottom + left_right


def neighbors(x: int, y: int, width: int, height: int) -> list[tuple[int, int]]:
    points = []
    if x > 0:
        points.append((x - 1, y))
    if x + 1 < width:
        points.append((x + 1, y))
    if y > 0:
        points.append((x, y - 1))
    if y + 1 < height:
        points.append((x, y + 1))
    return points


def is_chroma_key(pixel: tuple[int, int, int, int]) -> bool:
    red, green, blue, alpha = pixel
    return alpha > 0 and green > 140 and red < 120 and blue < 120 and green - max(red, blue) > 45


def is_strict_chroma(pixel: tuple[int, int, int, int]) -> bool:
    red, green, blue, alpha = pixel
    return alpha > 0 and green > 170 and red < 80 and blue < 80 and green - max(red, blue) > 80


def is_green_fringe(pixel: tuple[int, int, int, int]) -> bool:
    red, green, blue, alpha = pixel
    return alpha > 0 and green > 105 and red < 145 and blue < 145 and green - max(red, blue) > 28


def pixels(image: Image.Image):
    getter = getattr(image, "get_flattened_data", None)
    return getter() if getter else image.getdata()


def save_contact_sheet(images: list[tuple[str, Image.Image]]) -> None:
    cols, tile_w, tile_h = 2, 434, 170
    sheet = checker((cols * tile_w, 5 * tile_h))
    for index, (name, image) in enumerate(images):
        tile = make_tile(name, image, (tile_w, tile_h))
        sheet.alpha_composite(tile, ((index % cols) * tile_w, (index // cols) * tile_h))
    sheet.save(SHOT_ROOT / "background-alpha-contact-sheet.png")


def make_tile(name: str, image: Image.Image, size: tuple[int, int]) -> Image.Image:
    tile = Image.new("RGBA", size, (255, 255, 255, 255))
    thumb = checker((size[0], size[1] - 20))
    copy = image.copy()
    copy.thumbnail((size[0], size[1] - 20), Image.Resampling.LANCZOS)
    thumb.alpha_composite(copy, (0, thumb.size[1] - copy.size[1]))
    tile.alpha_composite(thumb, (0, 20))
    ImageDraw.Draw(tile).text((4, 4), name, fill=(0, 0, 0, 255))
    return tile


def checker(size: tuple[int, int]) -> Image.Image:
    image = Image.new("RGBA", size, (190, 194, 204, 255))
    draw = ImageDraw.Draw(image)
    for y in range(0, size[1], 16):
        for x in range(0, size[0], 16):
            if (x // 16 + y // 16) % 2:
                draw.rectangle((x, y, x + 15, y + 15), fill=(132, 138, 150, 255))
    return image


def write_png(path: Path, image: Image.Image) -> None:
    out = BytesIO()
    image.save(out, format="PNG")
    path.write_bytes(out.getvalue())


if __name__ == "__main__":
    main()
