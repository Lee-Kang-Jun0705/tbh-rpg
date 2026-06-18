import type { Entity, SimState, SkillEvent } from "../sim/types";
import type { EffectSprite, FloatingText, VisualEffect } from "./types";
import { currentLocale } from "./i18n";
import { phrase } from "./localize";

type FloatDraft = Omit<FloatingText, "id">;
type EffectDraft = Omit<VisualEffect, "id">;
type SkillFxMap = Partial<Record<string, EffectSprite>>;

const newClassImpactFx: SkillFxMap = {
  knight_bash: "slash_thin",
  knight_guard: "light_orb",
  knight_linebreak: "trail",
  ranger_quickshot: "spark_line",
  ranger_volley: "slash_curve",
  ranger_snare: "rune",
  sorcerer_chain: "spark_line",
  sorcerer_orb: "swirl",
  sorcerer_field: "magic_ring",
  paladin_strike: "star_cross",
  paladin_heal: "star_glow",
  paladin_aegis: "light_orb",
  druid_thorns: "smoke",
  druid_roots: "rune",
  druid_bloom: "star_glow",
};

const newClassCastFx: SkillFxMap = {
  knight_bash: "hit_burst",
  knight_guard: "star_cross",
  knight_linebreak: "slash_arc",
  ranger_quickshot: "trail",
  ranger_volley: "spark_line",
  ranger_snare: "smoke",
  sorcerer_chain: "swirl",
  sorcerer_orb: "light_orb",
  sorcerer_field: "flame_tiny",
  paladin_strike: "light_orb",
  paladin_heal: "magic_burst",
  paladin_aegis: "star_cross",
  druid_thorns: "slash_curve",
  druid_roots: "swirl",
  druid_bloom: "magic_burst",
};

export function collectFloats(prev: SimState, next: SimState, startId: number): FloatingText[] {
  const items = [
    ...damageFloats(prev.enemies, next.enemies, "#ffd166"),
    ...damageFloats(prev.heroes, next.heroes, "#ff6b6b"),
    ...skillFloats(next),
  ];
  return items.map((item, index) => ({ ...item, id: startId + index }));
}

export function ageFloats(floats: FloatingText[], dt: number): FloatingText[] {
  return floats.map((item) => ({ ...item, age: item.age + dt })).filter((item) => item.age < 0.9);
}

export function collectEffects(prev: SimState, next: SimState, startId: number): VisualEffect[] {
  const items = [
    ...hitEffects(prev.enemies, next.enemies),
    ...hitEffects(prev.heroes, next.heroes),
    ...skillEffects(next),
  ];
  return items.map((item, index) => ({ ...item, id: startId + index }));
}

export function ageEffects(effects: VisualEffect[], dt: number): VisualEffect[] {
  return effects.map((item) => ({ ...item, age: item.age + dt })).filter((item) => item.age < item.duration);
}

function damageFloats(before: Entity[], after: Entity[], color: string): FloatDraft[] {
  return before.flatMap((entity) => {
    const damage = entity.hp - (findEntity(after, entity.id)?.hp ?? 0);
    return damageFloat(entity, damage, color);
  });
}

function damageFloat(entity: Entity, damage: number, color: string): FloatDraft[] {
  if (damage <= 0) return [];
  return [{ x: entity.pos.x, y: entity.pos.y - 18, text: `-${Math.round(damage)}`, age: 0, color }];
}

function skillFloats(state: SimState): FloatDraft[] {
  const locale = currentLocale();
  return (state.events ?? [])
    .filter((event) => !event.silent)
    .map((event) => ({
      x: event.x,
      y: event.y,
      text: phrase(event.text, locale),
      age: 0,
      color: event.color,
    }));
}

function hitEffects(before: Entity[], after: Entity[]): EffectDraft[] {
  return before.flatMap((entity, index) => {
    const damage = entity.hp - (findEntity(after, entity.id)?.hp ?? 0);
    return hitEffect(entity, damage, index);
  });
}

function hitEffect(entity: Entity, damage: number, index: number): EffectDraft[] {
  if (damage <= 0) return [];
  const sprite = entity.kind === "enemy" ? enemyHitSprite(index) : "hit_burst";
  return [{ x: entity.pos.x, y: entity.pos.y - 12, sprite, age: 0, duration: 0.28 }];
}

function enemyHitSprite(index: number): EffectSprite {
  return index % 2 === 0 ? "hit_flash" : "spark";
}

function skillEffects(state: SimState): EffectDraft[] {
  return (state.events ?? []).flatMap((event) => skillEffectDrafts(event));
}

function skillEffectDrafts(event: SkillEvent): EffectDraft[] {
  const cast = newClassCastFx[event.skillId ?? ""];
  const projectile = projectileSprite(event);
  if (!projectile) return impactEffects(event, cast);
  const shot = projectileDraft(event, projectile);
  const impact = effectDraft(event.targetX ?? event.x, event.targetY ?? event.y, impactSprite(event));
  return cast ? [effectDraft(event.x, event.y, cast), shot, impact] : [shot, impact];
}

function impactEffects(event: SkillEvent, cast?: EffectSprite): EffectDraft[] {
  const impact = effectDraft(event.targetX ?? event.x, event.targetY ?? event.y, skillSprite(event));
  return cast ? [effectDraft(event.x, event.y, cast), impact] : [impact];
}

function effectDraft(x: number, y: number, sprite: EffectSprite): EffectDraft {
  return { x, y, sprite, age: 0, duration: skillDuration(sprite) };
}

function projectileDraft(event: SkillEvent, sprite: EffectSprite): EffectDraft {
  const toX = event.targetX ?? event.x;
  const toY = event.targetY ?? event.y;
  return { x: event.x, y: event.y, sprite, age: 0, duration: 0.38, fromX: event.x, fromY: event.y, toX, toY, projectile: true };
}

function projectileSprite(event: SkillEvent): EffectSprite | undefined {
  const key = event.skillId ?? event.text;
  if (key.includes("arrow") || key.includes("archer_") || key.includes("ranger_")) return "projectile_arrow";
  if (key.includes("magic") || key.includes("mage_") || key.includes("sorcerer_") || key.includes("druid_")) return "projectile_magic";
}

function impactSprite(event: SkillEvent): EffectSprite {
  const key = event.skillId ?? event.text;
  if (key.includes("poison") || key.includes("venom") || key.includes("druid_thorns")) return "smoke";
  if (key.includes("snare") || key.includes("roots") || key.includes("freeze")) return "rune";
  return "projectile_impact";
}

function skillSprite(event: SkillEvent): EffectSprite {
  const key = event.skillId ?? event.text;
  const newClassSprite = newClassImpactFx[key];
  if (newClassSprite) return newClassSprite;
  if (key.includes("meteor")) return "explosion";
  if (key.includes("fire")) return "fire";
  if (key.includes("freeze")) return "magic_ring";
  if (key.includes("spin") || key.includes("fan") || event.text.includes("베기")) return "slash_arc";
  if (key.includes("pierce") || key.includes("multishot")) return "slash_curve";
  if (key.includes("poison") || key.includes("venom") || key.includes("rend")) return "smoke";
  if (key.includes("elite_venom")) return "smoke";
  if (key.includes("heal") || key.includes("bless")) return "magic_burst";
  if (key.includes("alchemy_gold")) return "rune";
  if (key.includes("manual_strike")) return "slash_arc";
  if (key.includes("boss_crusher")) return "explosion";
  if (key.includes("boss_duelist")) return "slash_thin";
  if (key.includes("boss_bulwark")) return "light_orb";
  if (key.includes("boss_sniper")) return "spark_line";
  if (key.includes("boss_rusher")) return "trail";
  if (key.includes("boss_hexer")) return "swirl";
  if (key.includes("boss_reaver")) return "fire";
  if (key.includes("boss_warden")) return "rune";
  if (key.includes("boss_summoner")) return "star_cross";
  if (key.includes("boss_bombardier")) return "magic_ring";
  if (key.includes("boss_frostbinder")) return "smoke";
  if (key.includes("boss_executioner")) return "magic_burst";
  return "spark";
}

function skillDuration(sprite: EffectSprite): number {
  if (sprite === "explosion" || sprite === "fire") return 0.46;
  if (sprite === "projectile_arrow" || sprite === "projectile_magic") return 0.38;
  if (sprite === "projectile_impact") return 0.28;
  if (sprite === "magic_ring" || sprite === "magic_burst" || sprite === "light_orb" || sprite === "rune") return 0.58;
  if (sprite === "star_cross" || sprite === "star_glow") return 0.6;
  if (sprite === "smoke") return 0.62;
  if (sprite === "swirl") return 0.5;
  return 0.34;
}

function findEntity(entities: Entity[], id: string): Entity | undefined {
  return entities.find((entity) => entity.id === id);
}
