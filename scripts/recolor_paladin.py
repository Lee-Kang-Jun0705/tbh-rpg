from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src/assets/characters/puny/warrior.png"
TARGET = ROOT / "src/assets/characters/generated/paladin.png"


def luminance(r: int, g: int, b: int) -> int:
    return int(0.2126 * r + 0.7152 * g + 0.0722 * b)


def skin_color(level: int) -> tuple[int, int, int]:
    if level > 190:
        return (255, 205, 156)
    if level > 130:
        return (226, 154, 96)
    return (103, 66, 43)


def gold_color(level: int) -> tuple[int, int, int]:
    if level > 165:
        return (255, 218, 112)
    if level > 95:
        return (198, 139, 42)
    return (89, 61, 25)


def steel_color(level: int) -> tuple[int, int, int]:
    if level > 205:
        return (218, 226, 224)
    if level > 145:
        return (184, 199, 214)
    if level > 75:
        return (80, 96, 126)
    return (31, 36, 54)


def recolor(pixel: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    r, g, b, a = pixel
    if a == 0:
        return pixel
    level = luminance(r, g, b)
    if level < 32:
        return (12, 16, 24, a)
    if r > 190 and 80 < g < 190 and b < 130:
        return (*skin_color(level), a)
    if r > g + 18 and g >= b:
        return (*gold_color(level), a)
    if b > r + 16 or g > r + 16:
        return (*steel_color(level), a)
    if 48 < r < 150 and 35 < g < 125 and b < 80:
        return (*gold_color(level), a)
    return (*steel_color(level), a)


def add_holy_trim(image: Image.Image) -> None:
    pixels = image.load()
    for row in range(4):
        y0 = row * 64
        for col in range(24):
            x0 = col * 32
            mark_cross(pixels, x0 + 15, y0 + 17)


def replace_hit_flash(image: Image.Image) -> None:
    for row in range(4):
        y0 = row * 64
        source = image.crop((96, y0, 128, y0 + 32))
        image.paste(source, (704, y0), source)


def mark_cross(pixels, cx: int, cy: int) -> None:
    for dx, dy in ((0, -1), (0, 0), (0, 1), (-1, 0), (1, 0)):
        x, y = cx + dx, cy + dy
        if pixels[x, y][3] > 0:
            pixels[x, y] = (255, 219, 96, pixels[x, y][3])


def pixels_of(image: Image.Image) -> list[tuple[int, int, int, int]]:
    getter = getattr(image, "get_flattened_data", image.getdata)
    return list(getter())


def main() -> None:
    image = Image.open(SOURCE).convert("RGBA")
    image.putdata([recolor(pixel) for pixel in pixels_of(image)])
    replace_hit_flash(image)
    add_holy_trim(image)
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    image.save(TARGET)
    print(f"PALADIN_RECOLOR_OK {TARGET.relative_to(ROOT)} {image.size[0]}x{image.size[1]}")


if __name__ == "__main__":
    main()
