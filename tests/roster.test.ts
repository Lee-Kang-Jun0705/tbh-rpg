import { describe, expect, test } from "vitest";
import { classStats } from "../src/data/classes";
import { heroStats, normalizeParty } from "../src/sim/heroes";
import { activePartySynergies, partySynergyStats } from "../src/sim/partySynergy";
import { recruitClassInState, recruitmentOffer } from "../src/sim/roster";
import { deserialize, serialize } from "../src/sim/save/core";
import { baseState } from "./support";

describe("roster formation", () => {
  test("normalizeParty follows saved formation order", () => {
    const state = {
      ...baseState(7),
      roster: { unlocked: ["mage", "warrior", "archer", "priest"], formation: ["priest", "warrior", "archer"] },
    };
    const next = normalizeParty(state);

    expect(next.heroes.map((hero) => hero.cls)).toEqual(["priest", "warrior", "archer"]);
    expect(next.player.cls).toBe("priest");
  });

  test("serialize and deserialize preserve roster", () => {
    const state = {
      ...baseState(8),
      roster: { unlocked: ["mage", "warrior", "archer", "rogue"], formation: ["rogue", "warrior", "archer"] },
    };
    const loaded = deserialize(serialize(state));

    expect(loaded.roster).toEqual({ ...state.roster, started: true });
  });

  test("serialize and deserialize preserve expanded party roster", () => {
    const base = baseState(81);
    const formation = ["knight", "ranger", "sorcerer", "paladin", "druid"] as const;
    const state = {
      ...base,
      runes: { ...base.runes, ranks: { "party-charter": 2, "skill-manual": 2 } },
      roster: { unlocked: ["warrior", "archer", "mage", "priest", "rogue", ...formation], formation: [...formation] },
    };
    const loaded = deserialize(serialize(state));

    expect(loaded.roster.formation).toEqual([...formation]);
    expect(loaded.heroes.map((hero) => hero.cls)).toEqual([...formation]);
  });

  test("party class synergies apply real combat stats", () => {
    const state = {
      ...baseState(9),
      roster: { unlocked: ["mage", "warrior", "archer", "priest"], formation: ["warrior", "priest", "mage"] },
    };
    const next = normalizeParty(state);
    const ids = activePartySynergies(next.heroes.map((hero) => hero.cls)).map((item) => item.id);

    expect(ids).toContain("guardian-vow");
    expect(partySynergyStats(["warrior", "priest"])).toMatchObject({ maxHp: 16, defense: 2 });
    expect(partySynergyStats(["knight", "paladin"])).toMatchObject({ maxHp: 22, defense: 4 });
    expect(partySynergyStats(["ranger", "druid"]).magicFind).toBe(0.04);
    expect(next.heroes[0].maxHp).toBe(heroStats("warrior", 1).maxHp + 16);
    expect(next.heroes[0].defense).toBe(heroStats("warrior", 1).defense + 4 + 2);
  });

  test("newly formed high-level recruits receive catch-up gear and full hp", () => {
    const base = baseState(10);
    const heroes = base.heroes.map((hero) => ({ ...hero, level: 80, hp: 12000, maxHp: 12000, power: 900, defense: 240 }));
    const next = normalizeParty({
      ...base,
      player: { ...heroes[0], exp: 0, gold: 0 },
      heroes,
      roster: { unlocked: ["mage", "warrior", "archer", "paladin"], formation: ["paladin", "warrior", "archer"] },
    });
    const paladin = next.heroes[0];

    expect(paladin.cls).toBe("paladin");
    expect(paladin.equipment?.weapon?.type).toBe("sword");
    expect(paladin.equipment?.armor?.stats.maxHp).toBeGreaterThan(0);
    expect(paladin.maxHp).toBeGreaterThan(heroStats("paladin", 80).maxHp);
    expect(paladin.hp).toBe(paladin.maxHp);
  });

  test("state recruitment spends gold and respects stage gates", () => {
    const rich = { ...baseState(82), player: { ...baseState(82).player, gold: 4000 } };
    const earlyPaladin = recruitClassInState(rich, "paladin");
    const priestReady = { ...rich, progress: { ...rich.progress, stage: 3 } };
    const priest = recruitClassInState(priestReady, "priest");
    const ready = { ...rich, progress: { ...rich.progress, stage: 10 } };
    const paladin = recruitClassInState(ready, "paladin");

    expect(earlyPaladin.roster.unlocked).not.toContain("paladin");
    expect(priest.roster.unlocked).toContain("priest");
    expect(priest.player.gold).toBe(3550);
    expect(recruitmentOffer(ready, "paladin").canRecruit).toBe(true);
    expect(paladin.roster.unlocked).toContain("paladin");
    expect(paladin.player.gold).toBe(2500);
  });

  test("locked base party classes still require earned gold after starter pick", () => {
    const state = {
      ...baseState(83),
      player: { ...baseState(83).player, gold: 0 },
      roster: { unlocked: ["warrior"], formation: ["warrior"], started: true },
    };
    const offer = recruitmentOffer(state, "mage");
    const funded = { ...state, player: { ...state.player, gold: offer.cost } };

    expect(offer.cost).toBeGreaterThan(0);
    expect(offer.canRecruit).toBe(false);
    expect(recruitmentOffer(funded, "mage").canRecruit).toBe(true);
  });

  test("late melee damage recruits survive enough to be real choices", () => {
    const rogue = effectiveHealth("rogue", 18);
    const archer = effectiveHealth("archer", 18);

    expect(rogue).toBeGreaterThanOrEqual(Math.round(archer * 1.08));
    expect(classStats.rogue.range).toBeGreaterThanOrEqual(22);
  });
});

function effectiveHealth(cls: Parameters<typeof heroStats>[0], level: number): number {
  const stats = heroStats(cls, level);
  return stats.maxHp + stats.defense * 10;
}
