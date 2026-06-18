import type { Motion, SimState } from "../sim/types";
import type { HeroClass } from "../data/classes";
import type { AudioEngine } from "./audio";

export type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type MageFrame = {
  id: string;
  row: number;
  col: number;
  cell: Rect;
  bbox: Rect;
};

export type MageFrameData = {
  sheet: { w: number; h: number; cellW: number };
  rows: { index: number; y: number; h: number; frames: number }[];
  frames: MageFrame[];
  sequences: Record<string, string[]>;
};

export type ClassFrameCell = { x: number; y: number; w: number; h: number };
export type ClassSpriteSheet = "classes" | "mage" | `puny-${HeroClass}`;
export type ClassMotionMap = Partial<Record<Motion, ClassFrameCell[]>>;

export type ClassFrameSet = {
  sheet: ClassSpriteSheet;
  sheetW: number;
  sheetH: number;
  desc?: string;
  motions: ClassMotionMap;
};

export type ClassFrameData = {
  note: string;
  classes: Record<string, ClassFrameSet>;
};

export type ClassFramePick = ClassFrameSet & {
  cell: ClassFrameCell;
};

export type EnemySpriteKey =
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

export type RenderAssets = {
  mage: HTMLImageElement;
  classes: HTMLImageElement;
  puny: Record<string, HTMLImageElement>;
  enemies: HTMLImageElement[];
  enemyTiles: Map<number, HTMLImageElement>;
  enemySprites: Record<EnemySpriteKey, HTMLImageElement>;
  backgrounds: BackgroundAssets;
  effects: Record<EffectSprite, string>;
};

export type BackgroundAssets = {
  themes: BackgroundTheme[];
};

export type BackgroundTheme = {
  id: string;
  backdrop: string;
  width: number;
  height: number;
};

export type EffectSprite =
  | "explosion"
  | "fire"
  | "flame_small"
  | "flame_tiny"
  | "hit_burst"
  | "hit_flash"
  | "light_orb"
  | "magic_burst"
  | "magic_ring"
  | "projectile_arrow"
  | "projectile_impact"
  | "projectile_magic"
  | "rune"
  | "slash_arc"
  | "slash_curve"
  | "slash_thin"
  | "spark"
  | "spark_line"
  | "smoke"
  | "star_cross"
  | "star_glow"
  | "swirl"
  | "trail";

export type VisualEffect = {
  id: number;
  x: number;
  y: number;
  sprite: EffectSprite;
  age: number;
  duration: number;
  fromX?: number;
  fromY?: number;
  toX?: number;
  toY?: number;
  projectile?: boolean;
};

export type FloatingText = {
  id: number;
  x: number;
  y: number;
  text: string;
  age: number;
  color: string;
};

export type GameRuntime = {
  state: SimState;
  assets: RenderAssets;
  audio: AudioEngine;
  floats: FloatingText[];
  effects: VisualEffect[];
  worldX: number;
  frameTime: number;
  paused: boolean;
  floatId: number;
  effectId: number;
};
