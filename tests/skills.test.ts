import { describe, expect, test } from "vitest";
import { classMeta, heroClasses } from "../src/data/classes";
import { classSkills } from "../src/data/skills";
import { tickSkills } from "../src/sim/skills";
import { step } from "../src/sim/tick";
import { equipmentStats } from "../src/sim/items";
import { initialSkillTactics, orderedActiveSkills } from "../src/sim/skillTactics";
import type { Entity, Item, ItemStats, SkillTacticState } from "../src/sim/types";
import { baseState } from "./support";

describe("skills", () => {
  test("steam class bundle labels hunter and slayer classes", () => {
    expect(classMeta.archer.name).toBe("헌터");
    expect(classMeta.archer.storeName).toBe("Hunter (Class)");
    expect(classMeta.rogue.name).toBe("슬레이어");
    expect(classSkills.archer[0].name).toBe("사냥덫");
    expect(classSkills.rogue[0].name).toBe("처형");
  });

  test("expanded roster has real skills for each new role", () => {
    expect(heroClasses).toEqual(expect.arrayContaining(["knight", "ranger", "sorcerer", "paladin", "druid"]));
    expect(classMeta.knight.role).toBe("방패 전열");
    expect(classMeta.ranger.role).toBe("기동 원거리");
    expect(classMeta.sorcerer.role).toBe("원소 폭격");
    expect(classMeta.paladin.role).toBe("보호/성역");
    expect(classMeta.druid.role).toBe("자연 회복/속박");
    for (const cls of ["knight", "ranger", "sorcerer", "paladin", "druid"] as const) {
      expect(classSkills[cls].filter((skill) => !skill.passive).length).toBeGreaterThanOrEqual(3);
      expect(classSkills[cls].some((skill) => skill.passive)).toBe(true);
    }
  });

  test("mage fire blast damages nearby enemies and emits a skill event", () => {
    const state = baseState(11);
    const hero = { ...state.heroes[0], cls: "mage" as const, cooldown: 0 };
    const enemies = [enemy("near-1", 22, 0), enemy("near-2", 26, 3), enemy("far", 90, 0)];
    const result = tickSkills({ ...state, enemies }, hero, state.rng);

    expect(hp(result.state.enemies, "near-1")).toBeLessThan(60);
    expect(hp(result.state.enemies, "near-2")).toBeLessThan(60);
    expect(hp(result.state.enemies, "far")).toBe(60);
    expect(result.state.events?.[0].text).toBe("화염폭발!");
    expect(result.hero.facing).toBe(1);
    expect(result.hero.motion).toBe("skill");
    expect(result.hero.cooldown).toBeGreaterThan(0);
    expect(result.hero.skills?.[0].cooldownMs).toBe(classSkills.mage[0].cooldownMs);
  });

  test("step runs ready class skills before the basic attack loop", () => {
    const state = baseState(12);
    const heroes = state.heroes.map((hero, index) => ({ ...hero, cls: index === 0 ? ("mage" as const) : hero.cls, cooldown: index === 0 ? 0 : 9 }));
    const enemies = [enemy("target", 20, 0, 200), enemy("splash", 24, 2, 200)].map(disarmEnemy);
    const next = step({ ...state, heroes, enemies, nextEnemyId: 3 }, 0);

    expect(next.events?.some((event) => event.text.endsWith("!"))).toBe(true);
    expect(hp(next.enemies, "splash")).toBeLessThan(200);
    expect(next.heroes[0].motion).toBe("skill");
  });

  test("hunter trap slows multiple nearby enemies", () => {
    const state = baseState(13);
    const hero = { ...state.heroes[1], cls: "archer" as const, power: 10, cooldown: 0 };
    const enemies = [enemy("near-1", 20, 0, 100), enemy("near-2", 25, 2, 100), enemy("near-3", 30, 3, 100)];
    const result = tickSkills({ ...state, enemies }, hero, state.rng);

    expect(result.state.events?.[0].text).toBe("사냥덫!");
    expect(result.state.enemies.filter((item) => item.cooldown > 0)).toHaveLength(3);
  });

  test("slayer execute scales with missing enemy health", () => {
    const state = baseState(14);
    const hero = { ...state.heroes[1], cls: "rogue" as const, power: 10, range: 40, cooldown: 0 };
    const full = tickSkills({ ...state, enemies: [enemy("full", 20, 0, 100, 100)] }, hero, state.rng);
    const wounded = tickSkills({ ...state, enemies: [enemy("wounded", 20, 0, 50, 100)] }, hero, state.rng);

    expect(50 - hp(wounded.state.enemies, "wounded")).toBeGreaterThan(100 - hp(full.state.enemies, "full"));
    expect(wounded.state.events?.[0].text).toBe("처형!");
  });

  test("slayer execute rotates fast enough for its melee risk", () => {
    const execute = classSkills.rogue.find((skill) => skill.id === "rogue_backstab");

    expect(execute?.cooldownMs).toBeLessThanOrEqual(2200);
    expect(execute?.power).toBeGreaterThanOrEqual(1.9);
  });

  test("skill tactics can prioritize a non-default active skill", () => {
    const state = baseState(15);
    const hero = { ...state.heroes[0], cls: "mage" as const, cooldown: 0 };
    const skillTactics: SkillTacticState = { priority: { mage: ["mage_freeze"] } };
    const result = tickSkills({ ...state, skillTactics, enemies: [enemy("target", 20, 0)] }, hero, state.rng);

    expect(result.state.events?.[0].skillId).toBe("mage_freeze");
    expect(result.state.enemies[0].cooldown).toBeGreaterThan(0);
  });

  test("support classes default to healing before damage skills", () => {
    const tactics = initialSkillTactics();

    expect(orderedActiveSkills("priest", tactics)[0].id).toBe("priest_heal");
    expect(orderedActiveSkills("paladin", tactics)[0].id).toBe("paladin_heal");
    expect(orderedActiveSkills("druid", tactics)[0].id).toBe("druid_bloom");
  });

  test("support loadouts fall through when the first heal has no target", () => {
    const blocked = { priest: "priest_heal", paladin: "paladin_heal", druid: "druid_bloom" };
    for (const cls of ["priest", "paladin", "druid"] as const) {
      const state = baseState(22);
      const hero = { ...state.heroes[0], cls, cooldown: 0, range: 70 };
      const runes = { ...state.runes, ranks: { "skill-manual": 2 } };
      const result = tickSkills({ ...state, runes, skillTactics: initialSkillTactics(), enemies: [enemy(`${cls}-target`, 20, 0)] }, hero, state.rng);

      expect(result.state.events?.[0].skillId).not.toBe(blocked[cls]);
      expect(result.state.events?.[0].skillId).toMatch(new RegExp(`^${cls}_`));
      expect(result.hero.motion).toBe("skill");
    }
  });

  test("rune of awakening lets the second active skill fire when the first is cooling down", () => {
    const state = baseState(20);
    const hero = {
      ...state.heroes[0],
      cls: "mage" as const,
      cooldown: 0,
      skills: [
        { id: "mage_fire_blast", cooldownMs: 9999 },
        { id: "mage_freeze", cooldownMs: 0 },
      ],
    };
    const runes = { ...state.runes, ranks: { "rune-awakening": 1 } };
    const result = tickSkills({ ...state, runes, enemies: [enemy("target", 20, 0)] }, hero, state.rng);

    expect(result.state.events?.[0].skillId).toBe("mage_freeze");
    expect(result.state.enemies[0].cooldown).toBeGreaterThan(0);
  });

  test("without rune of awakening only the first active skill slot is available", () => {
    const state = baseState(21);
    const hero = {
      ...state.heroes[0],
      cls: "mage" as const,
      cooldown: 0,
      skills: [
        { id: "mage_fire_blast", cooldownMs: 9999 },
        { id: "mage_freeze", cooldownMs: 0 },
      ],
    };
    const result = tickSkills({ ...state, enemies: [enemy("target", 20, 0)] }, hero, state.rng);

    expect(result.state.events ?? []).toHaveLength(0);
    expect(result.hero.skills).toHaveLength(1);
  });

  test("cooldown reduction gear shortens active skill cooldowns", () => {
    const state = baseState(16);
    const accessory = item("quick-charm", "accessory", { cooldownReduction: 0.5 });
    const hero = { ...state.heroes[0], cls: "mage" as const, cooldown: 0, equipment: { accessory } };
    const result = tickSkills({ ...state, enemies: [enemy("target", 20, 0)] }, hero, state.rng);

    expect(result.hero.skills?.[0].cooldownMs).toBeLessThan(classSkills.mage[0].cooldownMs);
    expect(result.hero.skills?.[0].cooldownMs).toBe(1800);
  });

  test("priest bless marks a timed power buff that affects derived stats", () => {
    const state = baseState(17);
    const priest = { ...state.heroes[0], cls: "priest" as const, cooldown: 0 };
    const mage = { ...state.heroes[1], cls: "mage" as const, pos: { x: 10, y: 0 } };
    const result = tickSkills(blessState(state, priest, mage), priest, state.rng);
    const blessed = result.state.heroes.find((hero) => hero.cls === "mage");

    expect(blessed?.buffSkillId).toBe("priest_bless");
    expect(equipmentStats(blessed!).power).toBe(13);
  });

  test("ranger volley and sorcerer chain hit multiple enemies", () => {
    const state = baseState(18);
    const ranger = { ...state.heroes[0], cls: "ranger" as const, power: 20, cooldown: 0 };
    const sorcerer = { ...state.heroes[1], cls: "sorcerer" as const, power: 20, cooldown: 0 };
    const enemies = [enemy("a", 20, 0), enemy("b", 24, 2), enemy("c", 28, 4), enemy("d", 80, 0)];
    const volley = tickSkills({ ...state, enemies, skillTactics: { priority: { ranger: ["ranger_volley"] } } }, ranger, state.rng);
    const chain = tickSkills({ ...state, enemies }, sorcerer, state.rng);

    expect(volley.state.enemies.filter((item) => item.hp < 60)).toHaveLength(4);
    expect(chain.state.enemies.filter((item) => item.hp < 60)).toHaveLength(3);
  });

  test("paladin and knight support skills change derived ally stats", () => {
    const state = baseState(19);
    const knight = { ...state.heroes[0], cls: "knight" as const, cooldown: 0 };
    const paladin = { ...state.heroes[1], cls: "paladin" as const, cooldown: 0, pos: { x: 8, y: 0 } };
    const guarded = tickSkills(supportState(state, knight, paladin, "knight", "knight_guard"), knight, state.rng);
    const target = guarded.state.heroes.find((hero) => hero.cls === "paladin");

    expect(target?.buffSkillId).toBe("knight_guard");
    expect(equipmentStats(target!).defense).toBe(10);
    expect(equipmentStats({ ...paladin, hp: 10, maxHp: 100 }).maxHp).toBe(24);
  });
});

function enemy(id: string, x: number, y: number, hpValue = 60, maxHp = hpValue): Entity {
  return {
    ...baseState(1).player,
    id,
    kind: "enemy",
    cls: "warrior",
    hp: hpValue,
    maxHp,
    defense: 0,
    pos: { x, y },
  };
}

function hp(enemies: Entity[], id: string): number {
  return enemies.find((enemy) => enemy.id === id)?.hp ?? 0;
}

function disarmEnemy(item: Entity): Entity {
  return { ...item, cooldown: 10, power: 0, range: 1 };
}

function item(id: string, slot: Item["slot"], stats: ItemStats): Item {
  return { id, name: id, slot, type: "ring", rarity: "Common", level: 1, power: 0, stats, affixes: [] };
}

function blessState(state: ReturnType<typeof baseState>, priest: Entity, mage: Entity): ReturnType<typeof baseState> {
  return {
    ...state,
    heroes: [priest, mage, state.heroes[2]],
    runes: { ...state.runes, ranks: { "skill-manual": 2 } },
    skillTactics: { priority: { priest: ["priest_bless"] } },
  };
}

function supportState(
  state: ReturnType<typeof baseState>,
  caster: Entity,
  ally: Entity,
  cls: "knight",
  skill: string,
): ReturnType<typeof baseState> {
  return { ...state, heroes: [caster, ally, state.heroes[2]], skillTactics: { priority: { [cls]: [skill] } } };
}
