import type { Motion } from "../sim/types";

export type EnemyMotionEffect = "idle" | "lunge" | "hit" | "collapse";

export type EnemyVisualInput = {
  boss?: boolean;
  bossPattern?: string;
  eliteTitle?: string;
  facing: number;
  motion: Motion;
};

const bossScale: Record<string, number> = {
  crusher: 1.42,
  duelist: 1.28,
  bulwark: 1.5,
  sniper: 1.22,
  rusher: 1.32,
  hexer: 1.34,
  reaver: 1.38,
  warden: 1.54,
  summoner: 1.48,
  bombardier: 1.36,
  frostbinder: 1.42,
  executioner: 1.46,
};

const bossFilter: Record<string, string> = {
  crusher: "drop-shadow(0 0 8px #ff9f45) contrast(1.16)",
  duelist: "drop-shadow(0 0 8px #ffe08a) saturate(1.25)",
  bulwark: "drop-shadow(0 0 9px #9be564) brightness(1.08)",
  sniper: "drop-shadow(0 0 8px #8ecae6) contrast(1.12)",
  rusher: "drop-shadow(0 0 9px #ff6b35) saturate(1.3)",
  hexer: "drop-shadow(0 0 9px #c77dff) hue-rotate(28deg)",
  reaver: "drop-shadow(0 0 9px #ff5d73) saturate(1.35)",
  warden: "drop-shadow(0 0 10px #7dd3fc) contrast(1.18)",
  summoner: "drop-shadow(0 0 10px #bde0fe) saturate(1.2)",
  bombardier: "drop-shadow(0 0 10px #ffadad) contrast(1.15)",
  frostbinder: "drop-shadow(0 0 10px #a0c4ff) hue-rotate(18deg)",
  executioner: "drop-shadow(0 0 10px #ffc6ff) saturate(1.28)",
};
const readableFilter = "drop-shadow(0 2px 2px rgba(0,0,0,.85)) drop-shadow(0 0 3px rgba(255,255,255,.55)) contrast(1.08)";

export function enemyMotionEffect(motion: Motion): EnemyMotionEffect {
  if (motion === "attack") return "lunge";
  if (motion === "hit") return "hit";
  if (motion === "dead") return "collapse";
  return "idle";
}

export function enemyScaleMul(input: Pick<EnemyVisualInput, "boss" | "bossPattern" | "eliteTitle">): number {
  const boss = input.boss ? bossScale[input.bossPattern ?? ""] ?? 1.34 : 1;
  const elite = input.eliteTitle && !input.boss ? 1.08 : 1;
  return Number((boss * elite).toFixed(3));
}

export function enemyBossVisual(pattern?: string): string | undefined {
  return pattern && bossScale[pattern] ? pattern : undefined;
}

export function enemyRootTransform(input: EnemyVisualInput, localTick: number): string {
  const dir = input.facing < 0 ? -1 : 1;
  const tick = Math.max(0, Math.floor(localTick));
  if (input.motion === "attack") return `translateX(${dir * attackShift(tick)}px) scale(1.04)`;
  if (input.motion === "hit") return `translate(${dir * -4}px, -2px) rotate(${dir * -3}deg)`;
  if (input.motion === "dead") return `translateY(8px) rotate(${dir * 10}deg) scaleY(0.56)`;
  return "";
}

export function enemyOpacity(input: Pick<EnemyVisualInput, "motion">): number {
  return input.motion === "dead" ? 0.62 : 1;
}

export function enemySpriteFilter(input: EnemyVisualInput): string {
  const filters = [readableFilter, bossVisualFilter(input), eliteVisualFilter(input), motionFilter(input.motion)].filter(Boolean);
  return filters.join(" ");
}

function attackShift(tick: number): number {
  if (tick <= 2) return 8;
  if (tick <= 4) return 4;
  return -2;
}

function bossVisualFilter(input: EnemyVisualInput): string {
  return input.boss ? bossFilter[input.bossPattern ?? ""] ?? "drop-shadow(0 0 8px #ffd166)" : "";
}

function eliteVisualFilter(input: EnemyVisualInput): string {
  return input.eliteTitle && !input.boss ? "drop-shadow(0 0 6px #c084fc)" : "";
}

function motionFilter(motion: Motion): string {
  if (motion === "hit") return "brightness(1.85) saturate(1.35)";
  if (motion === "dead") return "grayscale(.72) brightness(.64)";
  return "";
}
