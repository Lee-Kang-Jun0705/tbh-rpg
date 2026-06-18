import { heroClasses, classMeta } from "../data/classes";
import { monsterKinds } from "../data/monsters";
import { petDefs, supporterPetDefs } from "../sim/pets";
import type { Motion } from "../sim/types";
import classFrames from "./classFrames.json";
import { enemyFrameFor, monsterFamily } from "./enemyFrames";
import { petMonsterFamily } from "./petVisuals";
import type { ClassFrameCell, ClassFrameData, ClassFrameSet, RenderAssets } from "./types";

const frameData = classFrames as ClassFrameData;
const HERO_MOTIONS: Motion[] = ["idle", "walk", "attack", "skill", "hit", "dead"];
const MONSTER_FAMILIES = [...new Set(monsterKinds.map((monster) => monsterFamily(monster.id)))];
const AUDIT_REFRESH_TICKS = 6;

export function renderAssetAuditOverlay(stage: HTMLElement, assets: RenderAssets, tick: number): void {
  if (!assetAuditEnabled()) return removeAssetAudit(stage);
  const board = assetAuditBoard(stage);
  const bucket = `${Math.floor(tick / AUDIT_REFRESH_TICKS)}`;
  if (board.dataset.auditBucket === bucket) return;
  board.dataset.auditBucket = bucket;
  board.replaceChildren(
    auditHeader(),
    auditSection("Characters", heroCards(assets, tick), `${heroClasses.length}/10`),
    auditSection("Monsters", monsterCards(assets, tick), `${MONSTER_FAMILIES.length} families / ${monsterKinds.length} variants`),
    auditSection("Pets", petCards(assets, tick), `${petDefs.length + supporterPetDefs.length}/8`),
  );
}

function assetAuditEnabled(): boolean {
  return new URLSearchParams(location.search).has("assetAudit");
}

function removeAssetAudit(stage: HTMLElement): void {
  stage.ownerDocument.querySelector("#asset-audit-board")?.remove();
}

function assetAuditBoard(stage: HTMLElement): HTMLElement {
  const doc = stage.ownerDocument;
  let board = doc.querySelector<HTMLElement>("#asset-audit-board");
  if (board) return board;
  board = doc.createElement("aside");
  board.id = "asset-audit-board";
  doc.body.append(board);
  return board;
}

function auditHeader(): HTMLElement {
  const node = document.createElement("div");
  node.className = "asset-audit-header";
  node.innerHTML = "<b>Runtime Asset Audit</b><span>all sprites are live CSS backgrounds</span>";
  return node;
}

function auditSection(title: string, cards: HTMLElement[], count: string): HTMLElement {
  const section = document.createElement("section");
  section.className = "asset-audit-section";
  section.innerHTML = `<h2>${title}<small>${count}</small></h2>`;
  const grid = document.createElement("div");
  grid.className = "asset-audit-grid";
  grid.replaceChildren(...cards);
  section.append(grid);
  return section;
}

function heroCards(assets: RenderAssets, tick: number): HTMLElement[] {
  return heroClasses.map((cls) => {
    const set = frameData.classes[cls];
    const motion = HERO_MOTIONS[Math.floor(tick / 18) % HERO_MOTIONS.length];
    return spriteCard("hero", cls, classMeta[cls].name, set.sheet, heroImage(assets, set), set, motionCell(set, motion, tick), motion);
  });
}

function monsterCards(assets: RenderAssets, tick: number): HTMLElement[] {
  return MONSTER_FAMILIES.map((family) => {
    const frame = enemyFrameFor(family, "walk", tick);
    if (!frame) return textCard("monster", family, "missing", "none");
    return spriteCard("monster", family, family, frame.sheet, assets.enemySprites[frame.sheet], frame, frame.cell, "walk");
  });
}

function petCards(assets: RenderAssets, tick: number): HTMLElement[] {
  const pets = [...petDefs.map((pet) => [pet.id, pet.name] as const), ...supporterPetDefs.map((pet) => [pet.id, pet.name] as const)];
  return pets.map(([id, name]) => {
    const family = petMonsterFamily(id);
    const frame = family ? enemyFrameFor(family, "walk", tick) : undefined;
    if (!frame) return textCard("pet", id, name, "missing");
    return spriteCard("pet", id, name, `${frame.sheet} via ${family}`, assets.enemySprites[frame.sheet], frame, frame.cell, "walk");
  });
}

function spriteCard(kind: string, id: string, label: string, sheet: string, image: HTMLImageElement, set: { sheetW: number; sheetH: number }, cell: ClassFrameCell, motion: Motion): HTMLElement {
  const node = textCard(kind, id, label, sheet);
  const sprite = document.createElement("i");
  const scale = 1.55;
  sprite.style.width = `${Math.round(cell.w * scale)}px`;
  sprite.style.height = `${Math.round(cell.h * scale)}px`;
  sprite.style.backgroundImage = `url("${image.src}")`;
  sprite.style.backgroundSize = `${set.sheetW * scale}px ${set.sheetH * scale}px`;
  sprite.style.backgroundPosition = `${-cell.x * scale}px ${-cell.y * scale}px`;
  node.dataset.motion = motion;
  node.prepend(sprite);
  return node;
}

function textCard(kind: string, id: string, label: string, sheet: string): HTMLElement {
  const node = document.createElement("article");
  node.className = "asset-audit-card";
  node.dataset.auditKind = kind;
  node.dataset.auditId = id;
  node.dataset.sheet = sheet;
  node.innerHTML = `<b>${label}</b><span>${id}</span><small>${sheet}</small>`;
  return node;
}

function motionCell(set: ClassFrameSet, motion: Motion, tick: number): ClassFrameCell {
  const frames = set.motions[motion] ?? set.motions.walk ?? set.motions.idle ?? [];
  if (!frames.length) return { x: 0, y: 0, w: 32, h: 32 };
  const step = motion === "walk" || motion === "idle" ? Math.floor(tick / 8) : Math.floor(tick / 4);
  return frames[Math.min(frames.length - 1, step % frames.length)];
}

function heroImage(assets: RenderAssets, set: ClassFrameSet): HTMLImageElement {
  if (set.sheet === "mage") return assets.mage;
  if (set.sheet === "classes") return assets.classes;
  return assets.puny[set.sheet.replace("puny-", "")];
}
