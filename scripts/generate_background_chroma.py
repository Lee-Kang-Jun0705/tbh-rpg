from __future__ import annotations

from io import BytesIO
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
BG_ROOT = ROOT / "src/assets/bg/generated"
RAW_ROOT = ROOT / "src/assets/bg/image2_long_raw"
THEME_ROOT = ROOT / "src/assets/bg/themes"
SIZE = (2172, 724)
FILES = [
    "01-dawn-ruins",
    "02-moonlit-crypt",
    "03-emerald-forest",
    "04-volcanic-forge",
    "05-frozen-pass",
    "06-desert-bazaar",
    "07-arcane-library",
    "08-storm-coast",
    "09-crystal-cavern",
    "10-ivory-citadel",
]


def main() -> None:
    for path in [BG_ROOT / "chroma", BG_ROOT / "backdrops", THEME_ROOT]:
        path.mkdir(parents=True, exist_ok=True)
    clear_stale_grounds()
    for file in FILES:
        image = load_long_raw(file)
        write_png(BG_ROOT / "chroma" / f"{file}.png", image)


def clear_stale_grounds() -> None:
    ground_root = BG_ROOT / "grounds"
    ground_root.mkdir(parents=True, exist_ok=True)
    for path in ground_root.glob("*.png"):
        path.unlink()


def load_long_raw(file: str) -> Image.Image:
    path = RAW_ROOT / f"{file}.png"
    if not path.exists():
        raise SystemExit(f"IMAGE2_LONG_BACKGROUND_MISSING {path}")
    image = Image.open(path).convert("RGBA")
    if image.size != SIZE:
        raise SystemExit(f"IMAGE2_LONG_BACKGROUND_SIZE_FAIL {path} size={image.size}")
    return image


def write_png(path: Path, image: Image.Image) -> None:
    out = BytesIO()
    image.save(out, format="PNG")
    path.write_bytes(out.getvalue())


if __name__ == "__main__":
    main()
