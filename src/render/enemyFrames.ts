import type { MonsterId } from "../data/monsters";
import type { Motion } from "../sim/types";

export type EnemySpriteSheet =
  | "slime"
  | "bat"
  | "goblin"
  | "undead"
  | "ghost"
  | "spider"
  | "zombie"
  | "witch"
  | "beetle"
  | "cactus"
  | "crystal"
  | "eyerock"
  | "flameeye"
  | "frostturtle";
export type EnemyCell = { x: number; y: number; w: number; h: number };
export type EnemyFramePick = EnemyFrameSet & { cell: EnemyCell; frame: number };

export type EnemyFrameSet = {
  sheet: EnemySpriteSheet;
  sheetW: number;
  sheetH: number;
  scale: number;
  profile: string;
  motions: Partial<Record<Motion, EnemyCell[]>>;
};

const goblinRow = (row: number): EnemyCell[] => rowCells(0, row * 32, 32, 32, 6);
const undeadRow = (row: number): EnemyCell[] => rowCells(96, row * 48, 32, 48, 6);
const ghostRow = (x = 0, count = 6): EnemyCell[] => rowCells(x, 0, 32, 32, count);
const emanRow = (row: number, count = 3): EnemyCell[] => rowCells(0, row * 64, 64, 64, count);
const strip = (from: number, count: number): EnemyCell[] => rowCells(from * 32, 0, 32, 32, count);

const enemyFrameSets: Record<string, EnemyFrameSet> = {
  slime: set("slime", 88, 32, 1.35, rowCells(0, 0, 29, 32, 3)),
  bat: set("bat", 192, 64, 1.2, rowCells(0, 0, 32, 32, 6)),
  goblin: set("goblin", 256, 256, 1.18, goblinRow(0)),
  skeleton: set("undead", 288, 256, 1.34, undeadRow(1), "skeleton", { attack: undeadRow(2), hit: [undeadRow(1)[0]], dead: undeadRow(3) }),
  orc: set("goblin", 256, 256, 1.28, goblinRow(3)),
  demon: set("undead", 288, 256, 1.18, undeadRow(3)),
  zombie: stripSet("zombie", 1280, 1.48, strip(5, 8), strip(26, 5), strip(1, 1), strip(2, 3)),
  spider: set("spider", 51, 20, 1.95, rowCells(0, 0, 17, 20, 3)),
  ghost: set("ghost", 192, 32, 1.35, rowCells(0, 0, 32, 32, 6)),
  witch: stripSet("witch", 1280, 1.5, strip(6, 8), strip(23, 6), strip(1, 1), strip(2, 4)),
  brute: set("goblin", 256, 256, 1.45, goblinRow(5)),
  beetle: set("beetle", 256, 192, 0.9, emanRow(2, 4)),
  cactus: set("cactus", 192, 64, 0.88, emanRow(0)),
  crystal: set("crystal", 192, 256, 0.82, emanRow(0)),
  eyerock: set("eyerock", 192, 256, 0.9, emanRow(1)),
  flameeye: set("flameeye", 128, 128, 0.82, emanRow(0, 2), "flameeye", { dead: emanRow(1, 2) }),
  frostturtle: set("frostturtle", 192, 256, 0.86, emanRow(1)),
};

const bossFrameSets: Record<string, EnemyFrameSet> = {
  crusher: bossSet("crusher", "goblin", 256, 256, 1.62, goblinRow(5), goblinRow(4), goblinRow(6), goblinRow(7)),
  duelist: bossSet("duelist", "goblin", 256, 256, 1.38, goblinRow(2), goblinRow(1), goblinRow(3), goblinRow(7)),
  bulwark: bossSet("bulwark", "undead", 288, 256, 1.42, undeadRow(4), undeadRow(2), undeadRow(0), undeadRow(4)),
  sniper: bossSet("sniper", "goblin", 256, 256, 1.32, goblinRow(1), goblinRow(2), goblinRow(0), goblinRow(7)),
  rusher: bossSet("rusher", "goblin", 256, 256, 1.48, goblinRow(3), goblinRow(4), goblinRow(5), goblinRow(7)),
  hexer: bossSet("hexer", "ghost", 192, 32, 1.7, ghostRow(), ghostRow(), ghostRow(64, 4), ghostRow(128, 2)),
  reaver: bossSet("reaver", "undead", 288, 256, 1.34, undeadRow(3), undeadRow(2), undeadRow(1), undeadRow(4)),
  warden: bossSet("warden", "undead", 288, 256, 1.5, undeadRow(1), undeadRow(0), undeadRow(2), undeadRow(4)),
  summoner: bossSet("summoner", "ghost", 192, 32, 1.58, ghostRow(0, 6), ghostRow(64, 4), ghostRow(128, 2), ghostRow(128, 2)),
  bombardier: bossSet("bombardier", "goblin", 256, 256, 1.44, goblinRow(4), goblinRow(6), goblinRow(5), goblinRow(7)),
  frostbinder: bossSet("frostbinder", "undead", 288, 256, 1.46, undeadRow(2), undeadRow(0), undeadRow(1), undeadRow(4)),
  executioner: bossSet("executioner", "goblin", 256, 256, 1.5, goblinRow(5), goblinRow(3), goblinRow(6), goblinRow(7)),
};

export function enemyFrameFor(
  monster: MonsterId | undefined,
  motion: Motion,
  localTick: number,
  bossPattern?: string,
): EnemyFramePick | undefined {
  const frames = frameSetFor(monster, bossPattern);
  if (!frames) return undefined;
  const cells = frames.motions[motion] ?? frames.motions.walk ?? frames.motions.idle;
  if (!cells?.length) return undefined;
  const frame = frameIndex(motion, localTick, cells.length);
  return { ...frames, cell: cells[frame], frame };
}

function frameSetFor(monster: MonsterId | undefined, bossPattern?: string): EnemyFrameSet | undefined {
  if (bossPattern) return bossFrameSets[bossPattern];
  return monster ? enemyFrameSets[monsterFamily(monster)] : undefined;
}

export function monsterFamily(monster: MonsterId): string {
  const parts = monster.split("-");
  return parts[parts.length - 1] ?? monster;
}

function set(
  sheet: EnemySpriteSheet,
  sheetW: number,
  sheetH: number,
  scale: number,
  walk: EnemyCell[],
  profile: string = sheet,
  extra: Partial<Record<Motion, EnemyCell[]>> = {},
): EnemyFrameSet {
  const idle = [walk[0]];
  const motions = { idle, walk, attack: walk, hit: idle, dead: idle, ...extra };
  return { sheet, sheetW, sheetH, scale, profile, motions };
}

function stripSet(
  sheet: EnemySpriteSheet,
  sheetW: number,
  scale: number,
  walk: EnemyCell[],
  attack: EnemyCell[],
  hit: EnemyCell[],
  dead: EnemyCell[],
): EnemyFrameSet {
  return set(sheet, sheetW, 32, scale, walk, sheet, { attack, hit, dead });
}

function bossSet(
  profile: string,
  sheet: EnemySpriteSheet,
  sheetW: number,
  sheetH: number,
  scale: number,
  walk: EnemyCell[],
  attack: EnemyCell[],
  hit: EnemyCell[],
  dead: EnemyCell[],
): EnemyFrameSet {
  return set(sheet, sheetW, sheetH, scale, walk, `boss-${profile}`, { attack, hit, dead });
}

function rowCells(x: number, y: number, w: number, h: number, count: number): EnemyCell[] {
  return Array.from({ length: count }, (_, index) => ({ x: x + index * w, y, w, h }));
}

function frameIndex(motion: Motion, localTick: number, count: number): number {
  const tick = Math.max(0, Math.floor(localTick));
  if (motion === "hit" || motion === "dead") return Math.min(tick, count - 1);
  return Math.floor(tick / 8) % count;
}
