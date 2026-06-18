import { describe, expect, test } from "vitest";
import { classStats } from "../src/data/classes";
import { classSkills } from "../src/data/skills";
import type { Rng } from "../src/sim/rng";
import { step } from "../src/sim/tick";
import { openRewardChest } from "../src/sim/rewards";
import type { HeroEntity, Item, ItemStats } from "../src/sim/types";
import { baseState } from "./support";

describe("tick", () => {
  test("step spawns through state rng when no enemy exists", () => {
    const state = baseState(5);
    const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 1 }));
    const next = step({ ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 } }, 0.1);

    expect(next.enemies).toHaveLength(4);
    expect(next.rng.calls).toBeGreaterThan(0);
  });

  test("step rewards killed enemies", () => {
    const state = baseState(1);
    const enemy = { ...state.player, id: "enemy-1", kind: "enemy" as const, hp: 1 };
    const next = step({ ...state, enemies: [enemy], nextEnemyId: 2 }, 1);

    expect(next.enemies.some((item) => item.id === "enemy-1")).toBe(false);
    expect(next.player.gold).toBeGreaterThan(0);
    expect(next.player.exp).toBeGreaterThan(0);
  });

  test("unselected supporter pets do not boost kill rewards", () => {
    const state = baseState(1);
    const enemy = { ...state.player, id: "enemy-1", kind: "enemy" as const, level: 1, hp: 1 };
    const next = step({ ...state, enemies: [enemy], nextEnemyId: 2 }, 1);

    expect(next.player.exp).toBe(4);
    expect(next.player.gold).toBe(1);
  });

  test("step can drop and auto-equip item from killed enemy", () => {
    const state = baseState(1);
    const dead = { ...state.player, id: "enemy-dead", kind: "enemy" as const, hp: 0 };
    const alive = [1, 2, 3, 4].map((i) => enemy(`enemy-${i}`));
    const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 9 }));
    const next = step({ ...state, rng: fixedRng(), heroes, enemies: [dead, ...alive] }, 0);

    expect(next.heroes.some((hero) => hero.equipment?.weapon)).toBe(true);
  });

  test("killed enemy drops stay in stash with origin when not upgrades", () => {
    const state = baseState(21);
    const held = item("held-strong", "weapon", { power: 5000 });
    const heroes = state.heroes.map((hero) => ({ ...hero, equipment: { weapon: held } }));
    const dead = { ...enemy("dead-skeleton"), monster: "ancient-skeleton", hp: 0 };
    const next = step({ ...state, rng: fixedRng(), heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [dead] }, 0);

    expect(next.stash.items[0].provenance).toMatchObject({ source: "drop", region: "새벽 폐허", monster: "ancient-skeleton" });
    expect(next.rewards.history[0]).toMatchObject({ source: "drop", title: "몬스터 드랍" });
  });

  test("step spawns a single boss when stage kill quota is full", () => {
    const state = { ...baseState(2), progress: { ...baseState(2).progress, stageKills: 10 } };
    const next = step(state, 0);

    expect(next.enemies).toHaveLength(1);
    expect(next.enemies[0].boss).toBe(true);
  });

  test("step waits for act boss chest before next act boss", () => {
    const state = actBossChestReady();
    const blocked = step(state, 0);
    const opened = step(openRewardChest(state), 0);

    expect(blocked.enemies.some((enemy) => enemy.boss)).toBe(false);
    expect(blocked.enemies).toHaveLength(4);
    expect(blocked.rewards.actBossChests).toBe(1);
    expect(opened.enemies.some((enemy) => enemy.boss)).toBe(true);
  });

  test("step advances stage after a boss death", () => {
    const state = { ...baseState(3), progress: { ...baseState(3).progress, stageKills: 10 } };
    const boss = { ...enemy("boss-1"), boss: true, hp: 0 };
    const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 9 }));
    const next = step({ ...state, heroes, enemies: [boss] }, 0);

    expect(next.progress.stage).toBe(2);
    expect(next.progress.stageKills).toBe(0);
    expect(next.enemies.some((enemy) => enemy.boss)).toBe(false);
  });

  test("step records final boss duo challenge achievement", () => {
    const state = {
      ...baseState(4),
      progress: { act: 3, stage: 10, difficulty: 4, stageKills: 10, bossKills: 119, stageStartedTick: 0 },
    };
    const heroes = state.heroes.map((hero, index) => ({ ...hero, hp: index < 2 ? hero.hp : 0, cooldown: 9 }));
    const boss = { ...enemy("boss-final"), boss: true, hp: 0 };
    const next = step({ ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [boss] }, 0);

    expect(next.achievements.duoClears).toBe(1);
    expect(next.achievements.unlocked).toContain("duo-torment");
  });

  test("venom elite attack leaves a poison dot on the hero", () => {
    const state = baseState(9);
    const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 9 }));
    const venom = { ...enemy("elite-venom"), eliteAffix: "venom" as const, eliteTitle: "맹독 정예", power: 10, cooldown: 0 };
    const next = step({ ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [venom] }, 0);

    expect(next.heroes[0].dot?.power).toBeGreaterThan(0);
    expect(next.events?.some((event) => event.skillId === "elite_venom")).toBe(true);
  });

  test("treasure elite grants more gold and exp than a normal enemy", () => {
    const state = baseState(10);
    const dead = { ...enemy("dead-normal"), level: 1, hp: 0 };
    const elite = { ...dead, id: "dead-treasure", eliteAffix: "treasure" as const, eliteRewardMul: 2, eliteTitle: "보물" };
    const normalReward = step({ ...state, enemies: [dead] }, 0);
    const eliteReward = step({ ...state, enemies: [elite] }, 0);

    expect(eliteReward.player.gold).toBeGreaterThan(normalReward.player.gold);
    expect(eliteReward.player.exp).toBeGreaterThan(normalReward.player.exp);
  });

  test("move speed gear increases hero travel distance", () => {
    const plain = movingState();
    const boots = item("dash-boots", "armor", { moveSpeed: 0.5 });
    const speedyHero = { ...plain.heroes[0], equipment: { armor: boots } };
    const fast = { ...plain, heroes: [speedyHero, ...plain.heroes.slice(1)], player: { ...speedyHero, exp: 0, gold: 0 } };

    expect(step(fast, 1).heroes[0].pos.x).toBeGreaterThan(step(plain, 1).heroes[0].pos.x);
  });

  test("mage splash basic attacks use reduced secondary damage", () => {
    const next = step(mageSplashState(), 0);
    const [primary, secondary, far] = next.enemies;
    const primaryDamage = 1000 - primary.hp;
    const secondaryDamage = 1000 - secondary.hp;

    expect(primaryDamage).toBeGreaterThan(secondaryDamage);
    expect(secondaryDamage).toBeGreaterThan(0);
    expect(far.hp).toBe(1000);
  });

  test("ranged heroes keep distance and emit projectile basic attacks", () => {
    const next = step(rangedBasicState(), 0.25);

    expect(next.heroes[0].pos.x).toBeLessThan(0);
    expect(next.events?.some((event) => event.skillId === "basic_arrow_archer" && event.silent)).toBe(true);
  });

  test("alive heroes do not stay in dead motion while targeting", () => {
    const state = baseState(12);
    const heroes = state.heroes.map((hero) => ({ ...hero, hp: hero.maxHp, motion: "dead" as const, cooldown: 9 }));
    const next = step({ ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [enemy("near")] }, 0);

    expect(next.heroes[0].hp).toBeGreaterThan(0);
    expect(next.heroes[0].motion).not.toBe("dead");
  });

  test("repeated basic attacks restart the same attack motion", () => {
    let state = repeatedAttackState();
    state = step(state, 0);
    const firstTick = state.heroes[0].motionTick;
    let settledDuringCooldown = false;
    let replayed = false;

    for (let i = 0; i < 80 && !replayed; i += 1) {
      state = step(state, 1 / 30);
      const hero = state.heroes[0];
      settledDuringCooldown ||= hero.motion === "idle" && hero.cooldown > 0;
      replayed = hero.motion === "attack" && (hero.motionTick ?? 0) > (firstTick ?? -1);
    }

    expect(settledDuringCooldown).toBe(true);
    expect(state.heroes[0].motion).toBe("attack");
    expect(state.heroes[0].motionTick).toBeGreaterThan(firstTick ?? -1);
  });

  test("legacy one-shot hero motions without a start tick do not freeze forever", () => {
    let state = staleOneShotMotionState("attack");

    for (let i = 0; i < 20; i += 1) state = step(state, 1 / 30);

    expect(state.heroes[0].motion).toBe("idle");
    expect(state.heroes[0].motionTick).toBeGreaterThan(0);
  });

  test("party wipe revives after death animation instead of staying prone forever", () => {
    let state = partyWipeState();

    for (let i = 0; i < 70; i += 1) state = step(state, 1 / 30);

    expect(state.heroes.every((hero) => hero.hp > 0)).toBe(true);
    expect(state.heroes.every((hero) => hero.motion !== "dead")).toBe(true);
  });

  test("boss wipes send the party back to normal waves before retry", () => {
    const next = step(bossWipeState(), 0);

    expect(next.heroes.every((hero) => hero.hp > 0)).toBe(true);
    expect(next.progress.stageKills).toBe(0);
    expect(next.enemies).toHaveLength(4);
    expect(next.enemies.some((enemy) => enemy.boss)).toBe(false);
  });
});

function enemy(id: string) {
  return { ...baseState(2).player, id, kind: "enemy" as const, hp: 10, cooldown: 9, range: 120, pos: { x: 0, y: 0 } };
}

function fixedRng(): Rng {
  const values = [0, 0, 0, 0, 0, 0, 0];
  let index = 0;
  const rng = (() => {
    rng.calls += 1;
    return values[index++] ?? 0;
  }) as Rng;
  rng.seed = 0;
  rng.calls = 0;
  return rng;
}

function actBossChestReady() {
  const state = baseState(6);
  const rewards = { ...state.rewards, chests: 1, actBossChests: 1 };
  const progress = { ...state.progress, stage: 10, stageKills: 10 };
  return { ...state, progress, rewards };
}

function movingState() {
  const state = baseState(11);
  const heroes = state.heroes.map((hero) => ({ ...hero, cooldown: 9, pos: { x: 0, y: 0 } }));
  const enemies = [0, 1, 2, 3].map((i) => ({ ...enemy(`far-${i}`), range: 1, pos: { x: 180 + i, y: 0 } }));
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies };
}

function repeatedAttackState() {
  const state = baseState(13);
  const warrior = { ...disableSkills(classHero(state, "warrior")), power: 1, cooldown: 0, range: classStats.warrior.range, pos: { x: 0, y: 0 } };
  const target = { ...enemy("durable"), hp: 10_000, maxHp: 10_000, cooldown: 999, range: 1, pos: { x: 10, y: 0 } };
  return { ...state, heroes: [warrior], player: { ...warrior, exp: 0, gold: 0 }, roster: starter("warrior"), enemies: [target] };
}

function mageSplashState() {
  const state = baseState(16);
  const mage = { ...disableSkills(state.heroes[0]), cls: "mage" as const, power: 80, cooldown: 0, range: 60, pos: { x: 0, y: 0 } };
  const idle = state.heroes.slice(1).map((hero) => ({ ...disableSkills(hero), cooldown: 9 }));
  const enemies = [
    { ...enemy("primary"), hp: 1000, maxHp: 1000, defense: 0, range: 1, pos: { x: 20, y: 0 } },
    { ...enemy("secondary"), hp: 1000, maxHp: 1000, defense: 0, range: 1, pos: { x: 45, y: 0 } },
    { ...enemy("far"), hp: 1000, maxHp: 1000, defense: 0, range: 1, pos: { x: 100, y: 0 } },
  ];
  return { ...state, heroes: [mage, ...idle], player: { ...mage, exp: 0, gold: 0 }, enemies };
}

function rangedBasicState() {
  const state = baseState(17);
  const archer = { ...disableSkills(classHero(state, "archer")), cooldown: 0, range: classStats.archer.range, pos: { x: 0, y: 0 } };
  const target = { ...enemy("close-target"), cooldown: 999, range: 1, pos: { x: 16, y: 0 } };
  return { ...state, heroes: [archer], player: { ...archer, exp: 0, gold: 0 }, roster: starter("archer"), enemies: [target] };
}

function staleOneShotMotionState(motion: HeroEntity["motion"]) {
  const state = baseState(14);
  const warrior = { ...disableSkills(classHero(state, "warrior")), motion, motionTick: undefined, cooldown: 9, range: classStats.warrior.range, pos: { x: 0, y: 0 } };
  const target = { ...enemy("near-stale"), range: 1, pos: { x: 10, y: 0 } };
  return { ...state, tick: 42, heroes: [warrior], player: { ...warrior, exp: 0, gold: 0 }, roster: starter("warrior"), enemies: [target] };
}

function partyWipeState() {
  const state = baseState(15);
  const heroes = state.heroes.map((hero) => ({ ...disableSkills(hero), hp: 0, motion: "dead" as const, motionTick: 0 }));
  return { ...state, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [] };
}

function bossWipeState() {
  const state = baseState(18);
  const heroes = state.heroes.map((hero) => ({ ...disableSkills(hero), hp: 0, motion: "dead" as const, motionTick: 0 }));
  const boss = { ...enemy("gate-boss"), boss: true, hp: 999, maxHp: 999, range: 1 };
  const progress = { ...state.progress, stageKills: 10 };
  return { ...state, tick: 70, progress, heroes, player: { ...heroes[0], exp: 0, gold: 0 }, enemies: [boss] };
}

function disableSkills(hero: HeroEntity): HeroEntity {
  const skills = classSkills[hero.cls].filter((skill) => !skill.passive);
  return { ...hero, skills: skills.map((skill) => ({ id: skill.id, cooldownMs: 99_999 })) };
}

function item(id: string, slot: Item["slot"], stats: ItemStats): Item {
  return { id, name: id, slot, type: "boots", rarity: "Common", level: 1, power: 0, stats, affixes: [] };
}

function classHero(state: ReturnType<typeof baseState>, cls: HeroEntity["cls"]): HeroEntity {
  return state.heroes.find((hero) => hero.cls === cls) ?? { ...state.heroes[0], cls };
}

function starter(cls: HeroEntity["cls"]) {
  return { unlocked: [cls], formation: [cls], started: true };
}
