import { describe, expect, test } from "vitest";
import { loadBuildPreset, normalizeBuildPresets, saveBuildPreset } from "../src/sim/buildPresets";
import { setStashAutoSalvageRank, setStashFilter, setStashSort, toggleStashAutoSalvage, toggleStashAutoShip } from "../src/sim/stash";
import { baseState } from "./support";

describe("build presets", () => {
  test("saves formation, skill priority, stash policy, and pet choice", () => {
    const base = configuredState();
    const saved = saveBuildPreset(base, 2);
    const preset = saved.buildPresets.presets[0];

    expect(preset.slot).toBe(2);
    expect(preset.formation).toEqual(["priest", "warrior", "mage"]);
    expect(preset.skillPriority.mage).toEqual(["mage_meteor", "mage_freeze"]);
    expect(preset.stash).toMatchObject({ autoSalvage: true, autoShip: true, autoSalvageMaxRank: "Rare", filter: "weapon", sort: "rarity" });
    expect(preset.petActive).toBe("supporter-dragon");
  });

  test("loads a saved preset into the active party strategy", () => {
    const saved = saveBuildPreset(configuredState(), 1);
    const changed = { ...saved, roster: { ...saved.roster, formation: ["warrior", "archer", "mage"] }, skillTactics: { priority: {} }, stash: baseState(92).stash };
    const loaded = loadBuildPreset(changed, 1);

    expect(loaded.roster.formation).toEqual(["priest", "warrior", "mage"]);
    expect(loaded.heroes.map((hero) => hero.cls)).toEqual(["priest", "warrior", "mage"]);
    expect(loaded.skillTactics.priority.mage).toEqual(["mage_meteor", "mage_freeze"]);
    expect(loaded.stash.filter).toBe("weapon");
    expect(loaded.stash.sort).toBe("rarity");
    expect(loaded.buildPresets.loaded).toBe(1);
  });

  test("normalizes invalid preset data without crashing saves", () => {
    const normalized = normalizeBuildPresets({ activeSlot: 9, saved: -1, loaded: 2, presets: [{ slot: 3, name: "", savedTick: 4, formation: ["mage", "bad" as never], skillPriority: { mage: ["bad", "mage_freeze"] } }] });

    expect(normalized.activeSlot).toBeUndefined();
    expect(normalized.saved).toBe(0);
    expect(normalized.loaded).toBe(2);
    expect(normalized.presets[0].formation).toEqual(["mage"]);
    expect(normalized.presets[0].skillPriority.mage).toEqual(["mage_freeze"]);
  });
});

function configuredState() {
  const base = baseState(91);
  const withStash = setStashSort(setStashFilter(setStashAutoSalvageRank(toggleStashAutoShip(toggleStashAutoSalvage(base)), "Rare"), "weapon"), "rarity");
  return {
    ...withStash,
    tick: 77,
    roster: { unlocked: ["mage", "warrior", "archer", "priest"], formation: ["priest", "warrior", "mage"] },
    skillTactics: { priority: { mage: ["mage_meteor", "mage_freeze"] } },
    pets: { ...base.pets, active: "supporter-dragon" },
  };
}
