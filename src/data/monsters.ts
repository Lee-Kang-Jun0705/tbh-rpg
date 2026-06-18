export type MonsterId = string;

export type MonsterKind = {
  id: MonsterId;
  name: string;
  hpMul: number;
  powerMul: number;
  speedMul: number;
  tile: number;
  minLevel: number;
};

type MonsterFamily = Omit<MonsterKind, "id" | "name" | "minLevel"> & {
  id: string;
  name: string;
  baseLevel: number;
};

type MonsterVariant = {
  id: string;
  name: string;
  level: number;
  hp: number;
  power: number;
  speed: number;
};

const families: MonsterFamily[] = [
  { id: "slime", name: "슬라임", hpMul: 0.8, powerMul: 0.75, speedMul: 0.8, tile: 16, baseLevel: 1 },
  { id: "bat", name: "박쥐", hpMul: 0.7, powerMul: 0.9, speedMul: 1.4, tile: 18, baseLevel: 1 },
  { id: "goblin", name: "고블린", hpMul: 1.0, powerMul: 1.0, speedMul: 1.1, tile: 96, baseLevel: 3 },
  { id: "skeleton", name: "스켈레톤", hpMul: 1.1, powerMul: 1.15, speedMul: 0.95, tile: 154, baseLevel: 5 },
  { id: "orc", name: "오크", hpMul: 1.5, powerMul: 1.3, speedMul: 0.85, tile: 30, baseLevel: 8 },
  { id: "demon", name: "데몬", hpMul: 1.9, powerMul: 1.6, speedMul: 1.0, tile: 116, baseLevel: 12 },
  { id: "spider", name: "거미", hpMul: 0.9, powerMul: 1.1, speedMul: 1.25, tile: 0, baseLevel: 15 },
  { id: "ghost", name: "망령", hpMul: 1.0, powerMul: 1.35, speedMul: 1.15, tile: 1, baseLevel: 18 },
  { id: "brute", name: "폭군", hpMul: 2.2, powerMul: 1.45, speedMul: 0.75, tile: 30, baseLevel: 22 },
  { id: "zombie", name: "좀비", hpMul: 1.25, powerMul: 1.05, speedMul: 0.82, tile: 154, baseLevel: 14 },
  { id: "witch", name: "마녀", hpMul: 0.95, powerMul: 1.55, speedMul: 1.06, tile: 1, baseLevel: 20 },
  { id: "beetle", name: "딱정벌레", hpMul: 1.35, powerMul: 1.1, speedMul: 1.12, tile: 0, baseLevel: 7 },
  { id: "cactus", name: "외눈 선인장", hpMul: 1.65, powerMul: 1.18, speedMul: 0.68, tile: 16, baseLevel: 11 },
  { id: "crystal", name: "수정 망령", hpMul: 1.45, powerMul: 1.55, speedMul: 0.92, tile: 1, baseLevel: 18 },
  { id: "eyerock", name: "외눈 바위", hpMul: 1.85, powerMul: 1.32, speedMul: 0.74, tile: 30, baseLevel: 22 },
  { id: "flameeye", name: "불꽃 눈", hpMul: 1.15, powerMul: 1.78, speedMul: 1.18, tile: 18, baseLevel: 26 },
  { id: "frostturtle", name: "서리 거북", hpMul: 2.25, powerMul: 1.36, speedMul: 0.58, tile: 116, baseLevel: 32 },
];

const variants: MonsterVariant[] = [
  { id: "plain", name: "", level: 0, hp: 1.0, power: 1.0, speed: 1.0 },
  { id: "scarred", name: "상처입은", level: 8, hp: 1.12, power: 1.08, speed: 1.0 },
  { id: "venom", name: "맹독", level: 16, hp: 1.18, power: 1.16, speed: 1.08 },
  { id: "elite", name: "정예", level: 24, hp: 1.32, power: 1.28, speed: 1.05 },
  { id: "ancient", name: "고대", level: 36, hp: 1.5, power: 1.42, speed: 0.98 },
  { id: "abyss", name: "심연", level: 52, hp: 1.75, power: 1.66, speed: 1.12 },
];

export const monsterKinds: MonsterKind[] = families.flatMap((family) => variants.map((variant) => makeMonster(family, variant)));

const byId = new Map(monsterKinds.map((kind) => [kind.id, kind]));

export function monsterById(id: MonsterId): MonsterKind {
  const kind = byId.get(id);
  if (!kind) throw new Error(`Unknown monster: ${id}`);
  return kind;
}

export function monsterTiles(): number[] {
  return [...new Set(monsterKinds.map((kind) => kind.tile))];
}

function makeMonster(family: MonsterFamily, variant: MonsterVariant): MonsterKind {
  return {
    id: variant.id === "plain" ? family.id : `${variant.id}-${family.id}`,
    name: [variant.name, family.name].filter(Boolean).join(" "),
    hpMul: scale(family.hpMul, variant.hp),
    powerMul: scale(family.powerMul, variant.power),
    speedMul: scale(family.speedMul, variant.speed),
    tile: family.tile,
    minLevel: family.baseLevel + variant.level,
  };
}

function scale(base: number, factor: number): number {
  return Number((base * factor).toFixed(3));
}
