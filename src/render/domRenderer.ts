import { monsterById } from "../data/monsters";
import { regionFor } from "../data/regions";
import type { Entity, Motion, Position, ProgressState, SimState } from "../sim/types";
import type {
  ClassFrameData,
  ClassFrameCell,
  ClassFramePick,
  ClassFrameSet,
  BackgroundTheme,
  EffectSprite,
  FloatingText,
  GameRuntime,
  RenderAssets,
  VisualEffect,
} from "./types";
import classFrames from "./classFrames.json";
import { backgroundThemeIndex } from "./backgroundThemes";
import { enemyFrameFor, type EnemyFramePick } from "./enemyFrames";
import { enemyBossVisual, enemyMotionEffect, enemyOpacity, enemyRootTransform, enemyScaleMul, enemySpriteFilter } from "./enemyVisuals";
import { renderAssetAuditOverlay } from "./assetAuditOverlay";
import { currentLocale, type Locale } from "./i18n";
import { phrase } from "./localize";
import { petMonsterFamily } from "./petVisuals";

type StageSize = { width: number; height: number };
type ScreenRect = { l: number; t: number; r: number; b: number };
type WorldNode = { far: HTMLDivElement };
type EffectMeta = { w: number; h: number; scale: number };

const PLAYER_SCALE = 1.34;
const ENEMY_SCALE = 0.9;
const PET_SCALE = 0.62;
const WORLD_SCALE = 1.38;
const WORLD_BAND_MIN_HEIGHT = 96;
const WORLD_BAND_MAX_HEIGHT = 116;
const WORLD_BAND_HEIGHT_RATIO = 0.14;
const WORLD_FOOT_OFFSET_RATIO = 0.84;
const GROUND_BASELINE_RATIO = 0.96;
const ACTOR_BOTTOM_SLACK = 8;
const FRAME_DIV = 8;
const ONE_SHOT_HOLD: Partial<Record<Motion, number>> = { attack: 10, skill: 12, hit: 8 };
const ENEMY_SPREAD_X = 7;
const ENEMY_SPREAD_Y = 3.5;
const frameData = classFrames as ClassFrameData;
const caches = new WeakMap<HTMLElement, RenderCache>();

type RenderCache = {
  world?: WorldNode;
  pet?: EntityNode;
  heroes: Map<string, EntityNode>;
  enemies: Map<string, EntityNode>;
  floats: Map<number, HTMLElement>;
  effects: Map<number, HTMLElement>;
};

type EntityNode = {
  root: HTMLDivElement;
  sprite: HTMLDivElement;
  hp?: HTMLElement;
  label?: HTMLElement;
  motion?: Motion;
  motionStartTick?: number;
  motionStamp?: number;
};

export function renderDomScene(stage: HTMLElement, runtime: GameRuntime): void {
  const cache = stageCache(stage);
  const camera = cameraPosition(runtime.state);
  const cameraX = camera.x;
  const cameraY = camera.y;
  syncWorld(stage, cache, runtime.assets, runtime.state.progress, runtime.worldX);
  syncHeroes(stage, cache, runtime.assets, runtime.state, cameraX, cameraY);
  syncActivePet(stage, cache, runtime.assets, runtime.state, cameraX, cameraY);
  syncEnemies(stage, cache, runtime.assets, runtime.state, cameraX, cameraY);
  syncEffects(stage, cache, runtime.assets, runtime.effects, cameraX, cameraY);
  syncFloats(stage, cache, runtime.floats, cameraX, cameraY);
  renderAssetAuditOverlay(stage, runtime.assets, runtime.state.tick);
}

function syncActivePet(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  state: SimState,
  cameraX: number,
  cameraY: number,
): void {
  const frame = activePetFrame(state);
  if (!frame) return removePet(cache);
  const node = cache.pet ?? createPet(stage, cache);
  const scale = PET_SCALE * frame.scale;
  const width = frame.cell.w * scale;
  const height = frame.cell.h * scale;
  node.root.dataset.pet = state.pets.active ?? "";
  node.root.dataset.motionSheet = frame.sheet;
  node.root.dataset.motionFrame = `${frame.frame}`;
  sizeNode(node, width, height);
  setFrameSprite(node.sprite, assets.enemySprites[frame.sheet], frame, scale, 1);
  node.root.style.opacity = "0.92";
  node.root.style.transform = petBob(state.tick);
  placeNode(stage, node.root, petPosition(state), width, height, cameraX, cameraY);
}

function activePetFrame(state: SimState): EnemyFramePick | undefined {
  const monster = petMonster(state.pets.active);
  return monster ? enemyFrameFor(monster, "walk", state.tick) : undefined;
}

export function cameraPosition(state: SimState): Position {
  return state.heroes.find((hero) => hero.hp > 0)?.pos ?? state.player.pos;
}

function stageCache(stage: HTMLElement): RenderCache {
  const found = caches.get(stage);
  if (found) return found;
  const cache = { heroes: new Map(), enemies: new Map(), floats: new Map(), effects: new Map() };
  caches.set(stage, cache);
  return cache;
}

function syncWorld(stage: HTMLElement, cache: RenderCache, assets: RenderAssets, progress: ProgressState, worldX: number): void {
  const world = cache.world ?? createWorld(stage, cache);
  const theme = assets.backgrounds.themes[backgroundThemeIndex(progress)];
  const fallback = assets.backgrounds.themes[0];
  const region = regionFor(progress);
  stage.dataset.backgroundTheme = theme?.id ?? "unknown";
  stage.dataset.regionName = region.name;
  setThemeLayer(world.far, theme ?? fallback, worldX, stageSize(stage));
}

function createWorld(stage: HTMLElement, cache: RenderCache): WorldNode {
  const far = document.createElement("div");
  far.className = "dom-world dom-world-far";
  stage.prepend(far);
  cache.world = { far };
  return cache.world;
}

function setThemeLayer(node: HTMLElement, theme: BackgroundTheme, offset: number, size: StageSize): void {
  const height = taskbarWorldBandHeight(size);
  const footOffset = worldFootOffset(height);
  const wrapped = theme.width > 0 ? offset % theme.width : offset;
  node.style.backgroundImage = `url("${theme.backdrop}")`;
  node.style.height = `${height}px`;
  node.style.backgroundSize = `${theme.width}px ${theme.height}px`;
  node.style.backgroundPositionX = `${-Math.round(wrapped)}px`;
  node.style.backgroundPositionY = `calc(100% + ${footOffset}px)`;
  node.dataset.worldBandHeight = `${height}`;
  node.dataset.worldBandWidth = `${theme.width}`;
  node.dataset.worldFootOffset = `${footOffset}`;
}

function worldFootOffset(height: number): number {
  return Math.round(height * WORLD_FOOT_OFFSET_RATIO);
}

function syncHeroes(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  state: SimState,
  cameraX: number,
  cameraY: number,
): void {
  const alive = new Set(state.heroes.map((hero) => hero.id));
  state.heroes.forEach((hero, index) => renderHero(stage, cache, assets, state, hero, index, cameraX, cameraY));
  cache.heroes.forEach((node, id) => {
    if (!alive.has(id)) removeNode(cache.heroes, id, node.root);
  });
}

function renderHero(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  state: SimState,
  hero: Entity,
  index: number,
  cameraX: number,
  cameraY: number,
): void {
  const node = cache.heroes.get(hero.id) ?? createHero(stage, cache, hero.id);
  const localTick = motionTick(node, hero.motion, state.tick, hero.motionTick);
  const displayMotion = heroDisplayMotion(hero.motion, localTick);
  const frame = classCell(hero.cls, displayMotion, localTick);
  const image = classImage(assets, frame);
  const cell = frame.cell;
  const width = cell.w * PLAYER_SCALE;
  const height = cell.h * PLAYER_SCALE;
  node.root.dataset.cls = hero.cls ?? "";
  node.root.dataset.motion = hero.motion;
  node.root.dataset.motionSheet = frame.sheet;
  node.root.dataset.motionFrame = `${cell.x},${cell.y}`;
  node.root.dataset.displayMotion = displayMotion;
  node.root.dataset.facing = hero.facing < 0 ? "left" : "right";
  node.root.dataset.motionAge = `${localTick}`;
  node.root.dataset.motionCell = `${cell.x},${cell.y}`;
  node.root.dataset.motionPhase = heroMotionPhase(displayMotion, localTick);
  node.root.dataset.hp = hpLabel(hero);
  applyHeroVisual(node, hero, displayMotion, localTick);
  sizeNode(node, width, height);
  setClassSprite(node.sprite, image, frame, hero.facing);
  setHp(node, hero.hp / hero.maxHp, hpLabel(hero));
  placeNode(stage, node.root, spreadPosition(hero.pos, index, state.heroes.length), width, height, cameraX, cameraY);
}

function syncEnemies(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  state: SimState,
  cameraX: number,
  cameraY: number,
): void {
  const alive = new Set(state.enemies.map((enemy) => enemy.id));
  state.enemies.forEach((enemy, index) => renderEnemy(stage, cache, assets, state, enemy, index, cameraX, cameraY));
  cache.enemies.forEach((node, id) => {
    if (!alive.has(id)) removeNode(cache.enemies, id, node.root);
  });
}

function renderEnemy(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  state: SimState,
  enemy: Entity,
  index: number,
  cameraX: number,
  cameraY: number,
): void {
  const node = cache.enemies.get(enemy.id) ?? createEnemy(stage, cache, enemy.id);
  const localTick = motionTick(node, enemy.motion, state.tick, enemy.motionTick);
  const frame = enemyFrameFor(enemy.monster, enemy.motion, localTick, enemy.bossPattern);
  const box = frame ? renderEnemyFrame(node, assets, frame, enemy) : renderEnemyTile(node, assets, enemy, index);
  applyEnemyVisual(node, enemy, localTick);
  setHp(node, enemy.hp / enemy.maxHp);
  setEnemyLabel(node, enemy);
  placeNode(stage, node.root, enemyRenderPosition(enemy.pos, index, state.enemies.length), box.width, box.height, cameraX, cameraY);
}

function renderEnemyFrame(node: EntityNode, assets: RenderAssets, frame: EnemyFramePick, enemy: Entity): StageSize {
  const image = assets.enemySprites[frame.sheet];
  const scale = ENEMY_SCALE * frame.scale * enemyScaleMul(enemy);
  const width = frame.cell.w * scale;
  const height = frame.cell.h * scale;
  sizeNode(node, width, height);
  setFrameSprite(node.sprite, image, frame, scale, enemy.facing);
  setEnemySpriteDataset(node.root, enemy, frame);
  return { width, height };
}

function renderEnemyTile(node: EntityNode, assets: RenderAssets, enemy: Entity, index: number): StageSize {
  const tile = enemyImage(assets, enemy, index);
  const scale = ENEMY_SCALE * enemyScaleMul(enemy);
  const width = tile.width * scale;
  const height = tile.height * scale;
  sizeNode(node, width, height);
  setTileSprite(node.sprite, tile, width, height, enemy.facing);
  clearEnemySpriteDataset(node.root);
  return { width, height };
}

function enemyImage(assets: RenderAssets, enemy: Entity, index: number): HTMLImageElement {
  const tile = enemy.monster ? monsterById(enemy.monster).tile : undefined;
  const image = tile ? assets.enemyTiles.get(tile) : undefined;
  return image ?? assets.enemies[index % assets.enemies.length];
}

function applyEnemyVisual(node: EntityNode, enemy: Entity, localTick: number): void {
  const input = { boss: enemy.boss, bossPattern: enemy.bossPattern, eliteTitle: enemy.eliteTitle, facing: enemy.facing, motion: enemy.motion };
  node.root.dataset.motion = enemy.motion;
  node.root.dataset.motionEffect = enemyMotionEffect(enemy.motion);
  setBossVisualDataset(node.root, enemy.bossPattern);
  node.root.style.transform = enemyRootTransform(input, localTick);
  node.root.style.opacity = `${enemyOpacity(input)}`;
  node.sprite.style.filter = enemySpriteFilter(input);
}

function setBossVisualDataset(root: HTMLElement, pattern?: string): void {
  const visual = enemyBossVisual(pattern);
  if (visual) root.dataset.bossVisual = visual;
  else delete root.dataset.bossVisual;
}

function syncEffects(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  effects: VisualEffect[],
  cameraX: number,
  cameraY: number,
): void {
  const alive = new Set(effects.map((item) => item.id));
  effects.forEach((item) => renderEffect(stage, cache, assets, item, cameraX, cameraY));
  cache.effects.forEach((node, id) => {
    if (!alive.has(id)) removeNode(cache.effects, id, node);
  });
}

function renderEffect(
  stage: HTMLElement,
  cache: RenderCache,
  assets: RenderAssets,
  item: VisualEffect,
  cameraX: number,
  cameraY: number,
): void {
  const node = cache.effects.get(item.id) ?? createEffect(stage, cache, item.id);
  const meta = effectMeta(item.sprite);
  const progress = Math.min(1, item.age / item.duration);
  const point = effectPoint(stage, item, progress, cameraX, cameraY);
  node.dataset.sprite = item.sprite;
  node.dataset.projectile = item.projectile ? "true" : "false";
  node.style.backgroundImage = `url("${assets.effects[item.sprite]}")`;
  node.style.width = `${meta.w}px`;
  node.style.height = `${meta.h}px`;
  node.style.left = `${Math.round(point.x)}px`;
  node.style.top = `${Math.round(point.y)}px`;
  node.style.opacity = `${Math.max(0, 1 - progress * 0.72)}`;
  node.style.transform = effectTransform(item, progress, meta.scale);
  node.style.zIndex = `${Math.round(point.y) + 120}`;
}

function createEffect(stage: HTMLElement, cache: RenderCache, id: number): HTMLElement {
  const node = document.createElement("div");
  node.className = "dom-effect";
  stage.append(node);
  cache.effects.set(id, node);
  return node;
}

function effectMeta(sprite: EffectSprite): EffectMeta {
  if (sprite === "explosion" || sprite === "fire") return { w: 72, h: 72, scale: 1.1 };
  if (sprite === "projectile_arrow" || sprite === "projectile_magic") return { w: 70, h: 24, scale: 0.88 };
  if (sprite === "projectile_impact") return { w: 42, h: 42, scale: 0.92 };
  if (sprite === "magic_ring" || sprite === "magic_burst" || sprite === "light_orb" || sprite === "rune") return { w: 64, h: 64, scale: 1 };
  if (sprite === "star_cross" || sprite === "star_glow") return { w: 70, h: 70, scale: 1.05 };
  if (sprite === "slash_arc" || sprite === "slash_curve" || sprite === "slash_thin") return { w: 76, h: 44, scale: 0.95 };
  if (sprite === "spark_line" || sprite === "trail") return { w: 92, h: 34, scale: 1 };
  if (sprite === "swirl") return { w: 66, h: 66, scale: 1 };
  if (sprite === "smoke") return { w: 58, h: 58, scale: 0.9 };
  if (sprite === "flame_small" || sprite === "flame_tiny") return { w: 44, h: 44, scale: 1 };
  return { w: 34, h: 34, scale: 1 };
}

function effectPoint(stage: HTMLElement, item: VisualEffect, progress: number, cameraX: number, cameraY: number): Position {
  const fromX = item.fromX ?? item.x;
  const fromY = item.fromY ?? item.y;
  const toX = item.toX ?? item.x;
  const toY = item.toY ?? item.y;
  const eased = item.projectile ? Math.min(1, progress * 1.15) : 0;
  return worldPoint(stage, { x: fromX + (toX - fromX) * eased, y: fromY + (toY - fromY) * eased }, cameraX, cameraY);
}

function effectTransform(item: VisualEffect, progress: number, scale: number): string {
  const grow = (scale + progress * 0.24).toFixed(3);
  const rotate = projectileAngle(item) ?? (slashLike(item.sprite) ? -8 : undefined);
  const angle = rotate === undefined ? "" : ` rotate(${rotate.toFixed(1)}deg)`;
  return `translate(-50%, -50%) scale(${grow})${angle}`;
}

function projectileAngle(item: VisualEffect): number | undefined {
  if (!item.projectile) return undefined;
  const dx = (item.toX ?? item.x) - (item.fromX ?? item.x);
  const dy = (item.toY ?? item.y) - (item.fromY ?? item.y);
  if (dx === 0 && dy === 0) return 0;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function slashLike(sprite: EffectSprite): boolean {
  return sprite === "slash_arc" || sprite === "slash_curve" || sprite === "slash_thin" || sprite === "spark_line" || sprite === "trail";
}

function syncFloats(
  stage: HTMLElement,
  cache: RenderCache,
  floats: FloatingText[],
  cameraX: number,
  cameraY: number,
): void {
  const alive = new Set(floats.map((item) => item.id));
  floats.forEach((item) => renderFloat(stage, cache, item, cameraX, cameraY));
  cache.floats.forEach((node, id) => {
    if (!alive.has(id)) removeNode(cache.floats, id, node);
  });
}

function renderFloat(stage: HTMLElement, cache: RenderCache, item: FloatingText, cameraX: number, cameraY: number): void {
  const node = cache.floats.get(item.id) ?? createFloat(stage, cache, item.id);
  const point = worldPoint(stage, { x: item.x, y: item.y }, cameraX, cameraY);
  node.textContent = phrase(item.text, currentLocale());
  node.style.color = item.color;
  node.style.opacity = `${Math.max(0, 1 - item.age)}`;
  node.style.left = `${Math.round(point.x)}px`;
  node.style.top = `${Math.round(point.y - item.age * 28)}px`;
}

function createEntity(stage: HTMLElement, className: string, withHp: boolean): EntityNode {
  const root = document.createElement("div");
  const sprite = document.createElement("div");
  root.className = `dom-entity ${className}`;
  sprite.className = "dom-sprite-layer";
  root.append(sprite);
  const node: EntityNode = { root, sprite };
  if (withHp) node.hp = appendHp(root);
  stage.append(root);
  return node;
}

function createEnemy(stage: HTMLElement, cache: RenderCache, id: string): EntityNode {
  const node = createEntity(stage, "dom-enemy", true);
  cache.enemies.set(id, node);
  return node;
}

function createHero(stage: HTMLElement, cache: RenderCache, id: string): EntityNode {
  const node = createEntity(stage, "dom-player", true);
  cache.heroes.set(id, node);
  return node;
}

function createPet(stage: HTMLElement, cache: RenderCache): EntityNode {
  const node = createEntity(stage, "dom-pet", false);
  cache.pet = node;
  return node;
}

function removePet(cache: RenderCache): void {
  if (!cache.pet) return;
  cache.pet.root.remove();
  delete cache.pet;
}

function petPosition(state: SimState): Position {
  const anchor = cameraPosition(state);
  return { x: anchor.x - 11, y: anchor.y + 2 };
}

function petBob(tick: number): string {
  return `translateY(${loopPulse(tick, [0, -2, -1, 1], 5)}px)`;
}

function petMonster(id?: string): string | undefined {
  return petMonsterFamily(id);
}

function createFloat(stage: HTMLElement, cache: RenderCache, id: number): HTMLElement {
  const node = document.createElement("span");
  node.className = "dom-float";
  stage.append(node);
  cache.floats.set(id, node);
  return node;
}

function appendHp(root: HTMLElement): HTMLElement {
  const bar = document.createElement("div");
  const fill = document.createElement("i");
  bar.className = "dom-hp";
  fill.className = "dom-hp-fill";
  bar.append(fill);
  root.append(bar);
  return fill;
}

function appendBossLabel(root: HTMLElement): HTMLElement {
  const label = document.createElement("span");
  label.className = "dom-boss-label";
  root.append(label);
  return label;
}

function sizeNode(node: EntityNode, width: number, height: number): void {
  node.root.style.width = `${width}px`;
  node.root.style.height = `${height}px`;
  node.sprite.style.width = `${width}px`;
  node.sprite.style.height = `${height}px`;
}

function motionTick(node: EntityNode, motion: Motion, tick: number, stamp?: number): number {
  const start = stamp ?? node.motionStartTick ?? tick;
  if (node.motion !== motion || node.motionStamp !== stamp) {
    node.motion = motion;
    node.motionStamp = stamp;
    node.motionStartTick = start;
  }
  return Math.max(0, tick - (node.motionStartTick ?? tick));
}

function classCell(cls: Entity["cls"], motion: Motion, localTick: number): ClassFramePick {
  return pickHeroMotionFrame(frameData.classes[cls] ?? frameData.classes.warrior, motion, localTick);
}

function classImage(assets: RenderAssets, frame: ClassFramePick): HTMLImageElement {
  if (frame.sheet === "mage") return assets.mage;
  if (frame.sheet === "classes") return assets.classes;
  const image = assets.puny[frame.sheet.replace("puny-", "")];
  if (!image) throw new Error(`Missing class sprite sheet: ${frame.sheet}`);
  return image;
}

export function pickMotionFrame(set: ClassFrameSet, motion: Motion, localTick: number): ClassFramePick {
  const frames = set.motions[motion] ?? set.motions.walk ?? set.motions.idle;
  if (!frames?.length) throw new Error(`Missing motion frames: ${motion}`);
  const index = frameIndex(motion, localTick, frames.length);
  return { ...set, cell: frames[index] };
}

export function pickHeroMotionFrame(set: ClassFrameSet, motion: Motion, localTick: number): ClassFramePick {
  if (motion === "attack" || motion === "skill") return pickPacedHeroActionFrame(set, motion, localTick);
  if (motion === "hit") return pickHeroHitFrame(set, localTick);
  if (motion === "dead") return pickHeroDeathFrame(set, localTick);
  return pickMotionFrame(set, motion, localTick);
}

export function heroDisplayMotion(motion: Motion, localTick: number): Motion {
  const hold = ONE_SHOT_HOLD[motion];
  return hold !== undefined && localTick > hold ? "idle" : motion;
}

function frameIndex(motion: Motion, localTick: number, count: number): number {
  const tick = Math.max(0, Math.floor(localTick));
  if (motion === "attack" || motion === "skill" || motion === "hit" || motion === "dead") return Math.min(tick, count - 1);
  return Math.floor(tick / FRAME_DIV) % count;
}

function pickPacedHeroActionFrame(set: ClassFrameSet, motion: Motion, localTick: number): ClassFramePick {
  const frames = set.motions[motion] ?? set.motions.walk ?? set.motions.idle;
  if (!frames?.length) throw new Error(`Missing motion frames: ${motion}`);
  const index = pacedFrameIndex(localTick, frames.length, ONE_SHOT_HOLD[motion] ?? frames.length);
  return withCell(set, frames[index]);
}

function pickHeroHitFrame(set: ClassFrameSet, localTick: number): ClassFramePick {
  const hit = set.motions.hit?.[0];
  const idle = set.motions.idle?.[0];
  return withCell(set, localTick <= 5 ? hit ?? idle : idle ?? hit);
}

function pickHeroDeathFrame(set: ClassFrameSet, localTick: number): ClassFramePick {
  const hit = set.motions.hit?.[0];
  const dead = set.motions.dead?.[0];
  const idle = set.motions.idle?.[0];
  if (localTick < 5) return withCell(set, hit ?? idle ?? dead);
  return withCell(set, dead ?? hit ?? idle);
}

function pacedFrameIndex(localTick: number, count: number, hold: number): number {
  const tick = Math.max(0, Math.floor(localTick));
  const span = Math.max(1, Math.ceil((hold + 1) / count));
  return Math.min(count - 1, Math.floor(tick / span));
}

function withCell(set: ClassFrameSet, cell?: ClassFrameCell): ClassFramePick {
  if (!cell) throw new Error(`Missing motion frame cell: ${set.sheet}`);
  return { ...set, cell };
}

function setClassSprite(sprite: HTMLElement, image: HTMLImageElement, frame: ClassFramePick, facing: number): void {
  const cell = frame.cell;
  sprite.style.backgroundImage = `url("${image.src}")`;
  sprite.style.backgroundSize = `${frame.sheetW * PLAYER_SCALE}px ${frame.sheetH * PLAYER_SCALE}px`;
  sprite.style.backgroundPosition = `${-cell.x * PLAYER_SCALE}px ${-cell.y * PLAYER_SCALE}px`;
  sprite.style.transform = facing < 0 ? "scaleX(-1)" : "scaleX(1)";
  sprite.style.filter = "";
  sprite.style.backgroundColor = "transparent";
}

function applyHeroVisual(node: EntityNode, hero: Entity, motion: Motion, localTick: number): void {
  const input = { facing: hero.facing, motion };
  node.root.dataset.motionEffect = heroMotionEffect(motion);
  node.root.style.opacity = `${heroOpacity(motion, localTick)}`;
  node.root.style.transform = heroRootTransform(input, localTick);
}

function heroMotionEffect(motion: Motion): string {
  if (motion === "attack") return "strike";
  if (motion === "skill") return "cast";
  if (motion === "hit") return "recoil";
  if (motion === "dead") return "collapse";
  return motion === "walk" ? "stride" : "idle";
}

function heroMotionPhase(motion: Motion, tick: number): string {
  if (motion === "attack" || motion === "skill") return tick < 3 ? "windup" : tick < 8 ? "impact" : "recover";
  if (motion === "hit") return tick < 4 ? "recoil" : "recover";
  if (motion === "dead") return tick < 4 ? "fall" : "settle";
  return motion;
}

function heroOpacity(motion: Motion, tick: number): number {
  if (motion !== "dead") return 1;
  return Math.max(0.34, 0.74 - Math.max(0, tick) * 0.025);
}

function heroRootTransform(input: { facing: number; motion: Motion }, tick: number): string {
  const dir = input.facing < 0 ? -1 : 1;
  if (input.motion === "walk") return `translate(${dir * loopPulse(tick, [0, 1, 0, -1], 4)}px, ${loopPulse(tick, [0, -2, 0, -1], 4)}px)`;
  if (input.motion === "idle") return `translateY(${loopPulse(tick, [0, -1, 0, 0], 10)}px)`;
  if (input.motion === "attack") return `translateX(${dir * motionPulse(tick, [0, -5, 14, 18, 11, 5, 2, 0])}px) scale(1.1)`;
  if (input.motion === "skill") return `translateY(${-motionPulse(tick, [0, 5, 10, 12, 9, 5, 2, 0])}px) scale(1.12)`;
  if (input.motion === "hit") return `translateX(${-dir * motionPulse(tick, [12, 8, 5, 2, 0])}px) scale(.95)`;
  if (input.motion === "dead") return `translateY(${Math.min(16, tick * 1.35)}px) scale(${Math.max(0.78, 1 - tick * 0.018)})`;
  return "translateY(0)";
}

function motionPulse(tick: number, values: number[]): number {
  return values[Math.min(Math.max(0, Math.floor(tick)), values.length - 1)] ?? 0;
}

function loopPulse(tick: number, values: number[], div: number): number {
  const index = Math.floor(Math.max(0, tick) / Math.max(1, div)) % values.length;
  return values[index] ?? 0;
}

function setFrameSprite(sprite: HTMLElement, image: HTMLImageElement, frame: EnemyFramePick, scale: number, facing: number): void {
  const cell = frame.cell;
  sprite.style.backgroundImage = `url("${image.src}")`;
  sprite.style.backgroundSize = `${frame.sheetW * scale}px ${frame.sheetH * scale}px`;
  sprite.style.backgroundPosition = `${-cell.x * scale}px ${-cell.y * scale}px`;
  sprite.style.transform = facing < 0 ? "scaleX(-1)" : "scaleX(1)";
  sprite.style.filter = "none";
  sprite.style.backgroundColor = "transparent";
}

function setTileSprite(sprite: HTMLElement, image: HTMLImageElement, width: number, height: number, facing: number): void {
  sprite.style.backgroundImage = `url("${image.src}")`;
  sprite.style.backgroundSize = `${width}px ${height}px`;
  sprite.style.backgroundPosition = "0 0";
  sprite.style.transform = facing < 0 ? "scaleX(1)" : "scaleX(-1)";
  sprite.style.backgroundColor = "transparent";
}

function setHp(node: EntityNode, ratio: number, label = ""): void {
  const width = Math.max(0, Math.min(1, ratio)) * 100;
  if (!node.hp) return;
  node.hp.style.width = `${width}%`;
  node.hp.parentElement?.setAttribute("data-hp-label", label);
}

function hpLabel(hero: Entity): string {
  return `${Math.ceil(Math.max(0, hero.hp))}/${hero.maxHp}`;
}

function setEnemyLabel(node: EntityNode, enemy: Entity): void {
  setEnemyDataset(node.root, enemy);
  const lines = enemyLabelLines(enemy);
  if (!lines.length) {
    if (node.label) node.label.hidden = true;
    return;
  }
  node.label ??= appendBossLabel(node.root);
  node.label.hidden = false;
  node.label.className = enemy.bossTitle ? "dom-boss-label" : "dom-boss-label dom-elite-label";
  setLabelLines(node.label, lines);
}

export function enemyLabelLines(
  enemy: Pick<Entity, "bossTitle" | "eliteTitle" | "bossLootLabel">,
  locale: Locale = currentLocale(),
): string[] {
  const title = enemy.bossTitle ?? enemy.eliteTitle;
  if (!title) return [];
  const lines = [phrase(title, locale)];
  if (enemy.bossTitle && enemy.bossLootLabel) lines.push(`${phrase("드랍", locale)} ${phrase(enemy.bossLootLabel, locale)}`);
  return lines;
}

function setLabelLines(label: HTMLElement, lines: string[]): void {
  const key = lines.join("\n");
  if (label.dataset.lines === key) return;
  label.dataset.lines = key;
  label.replaceChildren(...lines.map(labelLine));
}

function labelLine(text: string, index: number): HTMLElement {
  const span = document.createElement("span");
  span.className = index === 0 ? "dom-boss-title" : "dom-boss-loot";
  span.textContent = text;
  return span;
}

function setEnemyDataset(root: HTMLElement, enemy: Entity): void {
  if (enemy.monster) root.dataset.monster = enemy.monster;
  else delete root.dataset.monster;
  if (enemy.bossTitle) root.dataset.boss = enemy.bossTitle;
  else delete root.dataset.boss;
  if (enemy.bossLootLabel) root.dataset.bossLoot = enemy.bossLootLabel;
  else delete root.dataset.bossLoot;
  if (enemy.eliteTitle) root.dataset.elite = enemy.eliteTitle;
  else delete root.dataset.elite;
}

function setEnemySpriteDataset(root: HTMLElement, enemy: Entity, frame: EnemyFramePick): void {
  root.dataset.monster = enemy.monster ?? "";
  root.dataset.motionSheet = frame.sheet;
  root.dataset.motionProfile = frame.profile;
  root.dataset.motionFrame = `${frame.frame}`;
}

function clearEnemySpriteDataset(root: HTMLElement): void {
  delete root.dataset.motionSheet;
  delete root.dataset.motionProfile;
  delete root.dataset.motionFrame;
}

function placeNode(
  stage: HTMLElement,
  node: HTMLElement,
  pos: Position,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
): void {
  const rect = entityScreenRect(stageSize(stage), pos, width, height, cameraX, cameraY);
  node.style.left = `${rect.l}px`;
  node.style.top = `${rect.t}px`;
  node.style.zIndex = `${rect.b + 10}`;
}

function spreadPosition(pos: Position, index: number, total: number): Position {
  const center = (total - 1) / 2;
  return { x: pos.x + (index - center) * 4, y: pos.y + index * 0.4 };
}

export function enemyRenderPosition(pos: Position, index: number, total: number): Position {
  const center = (total - 1) / 2;
  const lane = index % 2 === 0 ? -1 : 1;
  return { x: pos.x + (index - center) * ENEMY_SPREAD_X, y: pos.y + lane * ENEMY_SPREAD_Y };
}

function worldPoint(stage: HTMLElement, pos: Position, cameraX: number, cameraY: number): Position {
  return screenPoint(stageSize(stage), pos, cameraX, cameraY);
}

function screenPoint(size: StageSize, pos: Position, cameraX: number, cameraY: number): Position {
  return {
    x: size.width / 2 + (pos.x - cameraX) * WORLD_SCALE,
    y: taskbarBaselineY(size) + (pos.y - cameraY) * 2,
  };
}

function taskbarBaselineY(size: StageSize): number {
  const band = taskbarWorldBandHeight(size);
  const top = size.height - band;
  return Math.round(top + band * GROUND_BASELINE_RATIO);
}

export function taskbarWorldBandHeight(size: StageSize): number {
  const ratioHeight = Math.round(size.height * WORLD_BAND_HEIGHT_RATIO);
  const target = Math.max(WORLD_BAND_MIN_HEIGHT, ratioHeight);
  return Math.min(size.height, Math.min(WORLD_BAND_MAX_HEIGHT, target));
}

function stageSize(stage: HTMLElement): StageSize {
  return { width: stage.clientWidth, height: stage.clientHeight };
}

export function entityScreenRect(
  size: StageSize,
  pos: Position,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
): ScreenRect {
  const point = screenPoint(size, pos, cameraX, cameraY);
  const x = clamp(point.x, width / 2, size.width - width / 2);
  const minBottom = actorMinBottom(size, height);
  const b = clamp(point.y, minBottom, size.height);
  return {
    l: Math.round(x - width / 2),
    t: Math.round(b - height),
    r: Math.round(x + width / 2),
    b: Math.round(b),
  };
}

function actorMinBottom(size: StageSize, height: number): number {
  const visibleBottom = Math.min(height, size.height);
  return Math.max(visibleBottom, size.height - ACTOR_BOTTOM_SLACK);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function removeNode<K>(map: Map<K, HTMLElement | EntityNode>, id: K, node: HTMLElement): void {
  node.remove();
  map.delete(id);
}
