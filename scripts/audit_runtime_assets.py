import json
import re
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
CHAR_DIR = ROOT / "src/assets/characters"
ENEMY_DIR = ROOT / "src/assets/enemies/animated"
FRAME_JSON = ROOT / "src/render/classFrames.json"
PETS_TS = ROOT / "src/sim/pets.ts"
DOM_RENDERER_TS = ROOT / "src/render/domRenderer.ts"
PET_VISUALS_TS = ROOT / "src/render/petVisuals.ts"

ENEMY_SHEETS = {
    "bat": ("bat_flight.png", (192, 64)),
    "beetle": ("eman_beetle.png", (256, 192)),
    "cactus": ("eman_cactus.png", (192, 64)),
    "crystal": ("eman_crystal.png", (192, 256)),
    "eyerock": ("eman_eye_rock.png", (192, 256)),
    "flameeye": ("eman_flame_eye.png", (128, 128)),
    "frostturtle": ("eman_frost_turtle.png", (192, 256)),
    "ghost": ("ghost_float.png", (192, 32)),
    "goblin": ("goblin_walk.png", (256, 256)),
    "slime": ("slime_hop.png", (88, 32)),
    "spider": ("spider_crawl.png", (51, 20)),
    "undead": ("undead_walk.png", (288, 256)),
    "witch": ("witch_cc0.png", (1280, 32)),
    "zombie": ("zombie_cc0.png", (1280, 32)),
}
MONSTER_FAMILIES = {
    "slime", "bat", "goblin", "skeleton", "orc", "demon", "zombie", "spider", "ghost", "witch", "brute",
    "beetle", "cactus", "crystal", "eyerock", "flameeye", "frostturtle",
}
FAMILY_SHEETS = {"skeleton": "undead", "orc": "goblin", "demon": "undead", "brute": "goblin"}


def sheet_path(sheet: str) -> Path:
    name = sheet.replace("puny-", "")
    folder = "generated" if name in {"knight", "ranger", "sorcerer", "paladin", "druid"} else "puny"
    return CHAR_DIR / folder / f"{name}.png"


def opaque_count(image: Image.Image, cell: dict) -> int:
    x, y, w, h = (cell[key] for key in ("x", "y", "w", "h"))
    return sum(1 for *_, a in pixels_of(image.crop((x, y, x + w, y + h))) if a)


def pixels_of(image: Image.Image) -> list[tuple[int, int, int, int]]:
    getter = getattr(image, "get_flattened_data", image.getdata)
    return list(getter())


def frame_bounds_ok(cell: dict, size: tuple[int, int]) -> bool:
    x, y, w, h = (cell[key] for key in ("x", "y", "w", "h"))
    return x >= 0 and y >= 0 and x + w <= size[0] and y + h <= size[1]


def assert_cell_pixels(name: str, motion: str, image: Image.Image, cell: dict) -> list[str]:
    errors = []
    if not frame_bounds_ok(cell, image.size):
        errors.append(f"{name}.{motion} frame out of bounds: {cell}")
    if opaque_count(image, cell) < 24:
        errors.append(f"{name}.{motion} frame has too few visible pixels: {cell}")
    return errors


def audit_heroes() -> list[str]:
    data = json.loads(FRAME_JSON.read_text())
    errors = []
    for name, frames in data["classes"].items():
        path = sheet_path(frames["sheet"])
        if not path.exists():
            errors.append(f"{name} missing sheet {path.relative_to(ROOT)}")
            continue
        image = Image.open(path).convert("RGBA")
        if image.size != (frames["sheetW"], frames["sheetH"]):
            errors.append(f"{name} sheet size mismatch {image.size}")
        for motion, cells in frames["motions"].items():
            for cell in cells:
                errors.extend(assert_cell_pixels(name, motion, image, cell))
    return errors


def audit_paladin_contrast() -> list[str]:
    data = json.loads(FRAME_JSON.read_text())
    image = Image.open(sheet_path(data["classes"]["paladin"]["sheet"])).convert("RGBA")
    cells = data["classes"]["paladin"]["motions"]["attack"]
    pixels = [p for cell in cells for p in pixels_of(image.crop(crop_box(cell))) if p[3]]
    hit_pixels = [p for cell in data["classes"]["paladin"]["motions"]["hit"] for p in pixels_of(image.crop(crop_box(cell))) if p[3]]
    dark = sum(1 for r, g, b, _ in pixels if r + g + b < 190)
    gold = sum(1 for r, g, b, _ in pixels if r > 180 and g > 120 and b < 130)
    hit_dark = sum(1 for r, g, b, _ in hit_pixels if r + g + b < 190)
    if dark < 120 or gold < 16 or hit_dark < 24:
        return [f"paladin contrast weak: dark={dark} gold={gold} hitDark={hit_dark}"]
    return []


def crop_box(cell: dict) -> tuple[int, int, int, int]:
    return (cell["x"], cell["y"], cell["x"] + cell["w"], cell["y"] + cell["h"])


def audit_enemy_assets() -> list[str]:
    errors = []
    for sheet, (file_name, expected) in ENEMY_SHEETS.items():
        path = ENEMY_DIR / file_name
        if not path.exists():
            errors.append(f"enemy sheet missing: {sheet}")
            continue
        if Image.open(path).size != expected:
            errors.append(f"enemy sheet size mismatch: {sheet}")
    for family in MONSTER_FAMILIES:
        if family_sheet(family) not in ENEMY_SHEETS:
            errors.append(f"monster family has no animated sheet: {family}")
    return errors


def family_sheet(family: str) -> str:
    return FAMILY_SHEETS.get(family, family)


def audit_pets() -> list[str]:
    pets = PETS_TS.read_text()
    mappings = pet_visual_map()
    errors = []
    for pet_id, family in re.findall(r'id: "([^"]+)".*?family: "([^"]+)"', pets):
        if family_sheet(family) not in ENEMY_SHEETS:
            errors.append(f"pet {pet_id} family lacks animation: {family}")
        if mappings.get(pet_id) != family:
            errors.append(f"pet {pet_id} visual map mismatch: {mappings.get(pet_id)} != {family}")
    for pet_id in re.findall(r'id: "(supporter-[^"]+)"', pets):
        if family_sheet(mappings.get(pet_id, "")) not in ENEMY_SHEETS:
            errors.append(f"supporter pet {pet_id} lacks visual map")
    return errors


def pet_visual_map() -> dict[str, str]:
    text = PET_VISUALS_TS.read_text()
    block = text.split("petVisualFamilies", 1)[1].split("};", 1)[0]
    pairs = re.findall(r'(?:"([^"]+)"|([a-zA-Z0-9_-]+)):\s*"([^"]+)"', block)
    return {(quoted or bare): value for quoted, bare, value in pairs}


def main() -> None:
    errors = audit_heroes() + audit_paladin_contrast() + audit_enemy_assets() + audit_pets()
    if errors:
        print("ASSET_AUDIT_FAIL")
        for error in errors:
            print(f"- {error}")
        raise SystemExit(1)
    print(f"ASSET_AUDIT_PASS heroes=10 enemySheets={len(ENEMY_SHEETS)} petDefs=8")


if __name__ == "__main__":
    main()
