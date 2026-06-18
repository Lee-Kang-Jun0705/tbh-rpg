import enemy0Url from "../assets/enemies/tile_0000.png";
import enemy1Url from "../assets/enemies/tile_0001.png";
import slimeUrl from "../assets/enemies/tile_0016.png";
import batUrl from "../assets/enemies/tile_0018.png";
import goblinUrl from "../assets/enemies/tile_0096.png";
import skeletonUrl from "../assets/enemies/tile_0154.png";
import orcUrl from "../assets/enemies/tile_0030.png";
import demonUrl from "../assets/enemies/tile_0116.png";
import batFlightUrl from "../assets/enemies/animated/bat_flight.png";
import ghostFloatUrl from "../assets/enemies/animated/ghost_float.png";
import goblinWalkUrl from "../assets/enemies/animated/goblin_walk.png";
import slimeHopUrl from "../assets/enemies/animated/slime_hop.png";
import spiderCrawlUrl from "../assets/enemies/animated/spider_crawl.png";
import undeadWalkUrl from "../assets/enemies/animated/undead_walk.png";
import witchCc0Url from "../assets/enemies/animated/witch_cc0.png";
import zombieCc0Url from "../assets/enemies/animated/zombie_cc0.png";
import emanBeetleUrl from "../assets/enemies/animated/eman_beetle.png";
import emanCactusUrl from "../assets/enemies/animated/eman_cactus.png";
import emanCrystalUrl from "../assets/enemies/animated/eman_crystal.png";
import emanEyeRockUrl from "../assets/enemies/animated/eman_eye_rock.png";
import emanFlameEyeUrl from "../assets/enemies/animated/eman_flame_eye.png";
import emanFrostTurtleUrl from "../assets/enemies/animated/eman_frost_turtle.png";
import mageUrl from "../assets/characters/player_mage_sheet.png";
import classesUrl from "../assets/characters/rpg_classes_rgba.png";
import punyArcherUrl from "../assets/characters/puny/archer.png";
import punyMageUrl from "../assets/characters/puny/mage.png";
import punyPriestUrl from "../assets/characters/puny/priest.png";
import punyRogueUrl from "../assets/characters/puny/rogue.png";
import punyWarriorUrl from "../assets/characters/puny/warrior.png";
import generatedDruidUrl from "../assets/characters/generated/druid.png";
import generatedKnightUrl from "../assets/characters/generated/knight.png";
import generatedPaladinUrl from "../assets/characters/generated/paladin.png";
import generatedRangerUrl from "../assets/characters/generated/ranger.png";
import generatedSorcererUrl from "../assets/characters/generated/sorcerer.png";
import explosionUrl from "../assets/effects/explosion.png";
import fireUrl from "../assets/effects/fire.png";
import flameSmallUrl from "../assets/effects/flame_small.png";
import flameTinyUrl from "../assets/effects/flame_tiny.png";
import hitBurstUrl from "../assets/effects/hit_burst.png";
import hitFlashUrl from "../assets/effects/hit_flash.png";
import lightOrbUrl from "../assets/effects/light_orb.png";
import magicBurstUrl from "../assets/effects/magic_burst.png";
import magicRingUrl from "../assets/effects/magic_ring.png";
import projectileArrowUrl from "../assets/effects/projectile_arrow.png";
import projectileImpactUrl from "../assets/effects/projectile_impact.png";
import projectileMagicUrl from "../assets/effects/projectile_magic.png";
import runeUrl from "../assets/effects/rune.png";
import slashArcUrl from "../assets/effects/slash_arc.png";
import slashCurveUrl from "../assets/effects/slash_curve.png";
import slashThinUrl from "../assets/effects/slash_thin.png";
import sparkUrl from "../assets/effects/spark.png";
import sparkLineUrl from "../assets/effects/spark_line.png";
import smokeUrl from "../assets/effects/smoke.png";
import starCrossUrl from "../assets/effects/star_cross.png";
import starGlowUrl from "../assets/effects/star_glow.png";
import swirlUrl from "../assets/effects/swirl.png";
import trailUrl from "../assets/effects/trail.png";
import { backgroundThemeDefs } from "./backgroundThemes";
import type { RenderAssets } from "./types";

const enemyTileUrls: [number, string][] = [
  [0, enemy0Url],
  [1, enemy1Url],
  [16, slimeUrl],
  [18, batUrl],
  [96, goblinUrl],
  [154, skeletonUrl],
  [30, orcUrl],
  [116, demonUrl],
];

const backdrops = import.meta.glob<string>("../assets/bg/generated/backdrops/*.png", { eager: true, import: "default", query: "?url" });

const backgrounds = {
  themes: backgroundThemeDefs.map((theme) => ({
    id: theme.id,
    backdrop: assetUrl(backdrops, `backdrops/${theme.file}.png`),
    width: 2172,
    height: 724,
  })),
};

const effects = {
  explosion: explosionUrl,
  fire: fireUrl,
  flame_small: flameSmallUrl,
  flame_tiny: flameTinyUrl,
  hit_burst: hitBurstUrl,
  hit_flash: hitFlashUrl,
  light_orb: lightOrbUrl,
  magic_burst: magicBurstUrl,
  magic_ring: magicRingUrl,
  projectile_arrow: projectileArrowUrl,
  projectile_impact: projectileImpactUrl,
  projectile_magic: projectileMagicUrl,
  rune: runeUrl,
  slash_arc: slashArcUrl,
  slash_curve: slashCurveUrl,
  slash_thin: slashThinUrl,
  spark: sparkUrl,
  spark_line: sparkLineUrl,
  smoke: smokeUrl,
  star_cross: starCrossUrl,
  star_glow: starGlowUrl,
  swirl: swirlUrl,
  trail: trailUrl,
};

const punyUrls: Record<string, string> = {
  archer: punyArcherUrl,
  druid: generatedDruidUrl,
  knight: generatedKnightUrl,
  mage: punyMageUrl,
  paladin: generatedPaladinUrl,
  priest: punyPriestUrl,
  ranger: generatedRangerUrl,
  rogue: punyRogueUrl,
  sorcerer: generatedSorcererUrl,
  warrior: punyWarriorUrl,
};

const enemySpriteUrls = {
  slime: slimeHopUrl,
  bat: batFlightUrl,
  goblin: goblinWalkUrl,
  undead: undeadWalkUrl,
  ghost: ghostFloatUrl,
  spider: spiderCrawlUrl,
  zombie: zombieCc0Url,
  witch: witchCc0Url,
  beetle: emanBeetleUrl,
  cactus: emanCactusUrl,
  crystal: emanCrystalUrl,
  eyerock: emanEyeRockUrl,
  flameeye: emanFlameEyeUrl,
  frostturtle: emanFrostTurtleUrl,
};

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image load failed: ${src}`));
    image.src = src;
  });
}

export async function loadAssets(): Promise<RenderAssets> {
  const [mage, classes, enemy0, enemy1, puny] = await Promise.all([
    loadImage(mageUrl),
    loadImage(classesUrl),
    loadImage(enemy0Url),
    loadImage(enemy1Url),
    loadPuny(),
  ]);
  const enemyTiles = await loadEnemyTiles();
  const enemySprites = await loadEnemySprites();
  return { mage, classes, puny, enemies: [enemy0, enemy1], enemyTiles, enemySprites, backgrounds, effects };
}

async function loadPuny(): Promise<Record<string, HTMLImageElement>> {
  const entries = await Promise.all(
    Object.entries(punyUrls).map(async ([cls, url]) => [cls, await loadImage(url)] as const),
  );
  return Object.fromEntries(entries);
}

async function loadEnemyTiles(): Promise<Map<number, HTMLImageElement>> {
  const entries = await Promise.all(
    enemyTileUrls.map(async ([tile, url]) => [tile, await loadImage(url)] as const),
  );
  return new Map(entries);
}

async function loadEnemySprites(): Promise<RenderAssets["enemySprites"]> {
  const entries = await Promise.all(
    Object.entries(enemySpriteUrls).map(async ([key, url]) => [key, await loadImage(url)] as const),
  );
  return Object.fromEntries(entries) as RenderAssets["enemySprites"];
}

function assetUrl(files: Record<string, string>, suffix: string): string {
  const found = Object.entries(files).find(([path]) => path.endsWith(suffix));
  if (!found) throw new Error(`Missing background asset: ${suffix}`);
  return found[1];
}
