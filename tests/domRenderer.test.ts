import { describe, expect, test } from "vitest";
import { heroClasses } from "../src/data/classes";
import classFrames from "../src/render/classFrames.json";
import { createInitialState } from "../src/render/state";
import type { ClassFrameData } from "../src/render/types";
import {
  cameraPosition,
  enemyLabelLines,
  enemyRenderPosition,
  entityScreenRect,
  heroDisplayMotion,
  pickHeroMotionFrame,
  pickMotionFrame,
  taskbarWorldBandHeight,
} from "../src/render/domRenderer";
import { step } from "../src/sim/tick";

const frameData = classFrames as ClassFrameData;
const classSheet = {
  warrior: "puny-warrior",
  archer: "puny-archer",
  mage: "puny-mage",
  priest: "puny-priest",
  rogue: "puny-rogue",
  knight: "puny-knight",
  ranger: "puny-ranger",
  sorcerer: "puny-sorcerer",
  paladin: "puny-paladin",
  druid: "puny-druid",
} as const;

describe("dom renderer camera", () => {
  test("keeps long-running saved player position inside the overlay", () => {
    const state = createInitialState();
    const savedPos = { ...state.player.pos, x: 620 };
    const staleX = 1728 / 2 + savedPos.x * 3;
    const rect = entityScreenRect(
      { width: 1728, height: 200 },
      savedPos,
      48,
      48,
      savedPos.x,
      savedPos.y,
    );

    expect(staleX).toBeGreaterThan(1728);
    expect(rect.l).toBeGreaterThanOrEqual(0);
    expect(rect.r).toBeLessThanOrEqual(1728);
    expect(rect.t).toBeGreaterThanOrEqual(0);
    expect(rect.b).toBeLessThanOrEqual(200);
  });

  test("keeps saved vertical drift inside the overlay", () => {
    const rect = entityScreenRect({ width: 1728, height: 200 }, { x: 0, y: 78 }, 48, 48, 0, 78);

    expect(rect.t).toBeGreaterThanOrEqual(0);
    expect(rect.b).toBeLessThanOrEqual(200);
  });

  test("anchors actors in a compact bottom taskbar band", () => {
    const size = { width: 1728, height: 724 };
    const rect = entityScreenRect(size, { x: 0, y: 0 }, 48, 48, 0, 0);

    expect(taskbarWorldBandHeight(size)).toBeLessThanOrEqual(132);
    expect(rect.b).toBeGreaterThanOrEqual(size.height - 32);
    expect(rect.t).toBeGreaterThanOrEqual(size.height - 180);
  });

  test("clamps old vertical drift to the bottom edge", () => {
    const size = { width: 1279, height: 1324 };
    const rect = entityScreenRect(size, { x: 0, y: 90 }, 75, 75, 0, 0);

    expect(rect.b).toBe(size.height);
    expect(rect.t).toBe(size.height - 75);
  });

  test("pulls upward saved drift back to the taskbar floor", () => {
    const size = { width: 1279, height: 220 };
    const rect = entityScreenRect(size, { x: 0, y: -90 }, 43, 43, 0, 0);

    expect(rect.b).toBeGreaterThanOrEqual(size.height - 8);
    expect(rect.t).toBeGreaterThanOrEqual(size.height - 60);
  });

  test("fans out clustered enemies for screen readability only", () => {
    const positions = [0, 1, 2, 3].map((i) => enemyRenderPosition({ x: 24, y: 0 }, i, 4));
    const xs = positions.map((p) => p.x);
    const ys = new Set(positions.map((p) => p.y));

    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20);
    expect(ys.size).toBe(2);
  });

  test("holds one-shot attack on the last frame", () => {
    const frame = pickMotionFrame(testFrameSet(), "attack", 99);

    expect(frame.cell).toEqual({ x: 32, y: 10, w: 32, h: 60 });
  });

  test("maps skill casts to dedicated skill cells", () => {
    const early = pickHeroMotionFrame(testFrameSet(), "skill", 1);
    const late = pickHeroMotionFrame(testFrameSet(), "skill", 9);

    expect(early.cell).toEqual({ x: 64, y: 10, w: 32, h: 60 });
    expect(late.cell).toEqual({ x: 96, y: 10, w: 32, h: 60 });
  });

  test("paces hero attack frames across the one-shot hold", () => {
    const set = frameData.classes.warrior;
    const early = pickHeroMotionFrame(set, "attack", 1);
    const mid = pickHeroMotionFrame(set, "attack", 4);
    const late = pickHeroMotionFrame(set, "attack", 9);

    expect(early.cell).toEqual(set.motions.attack?.[0]);
    expect(mid.cell).toEqual(set.motions.attack?.[1]);
    expect(late.cell).toEqual(set.motions.attack?.[3]);
  });

  test("animates hero death through hit, collapse, and held death frames", () => {
    const set = frameData.classes.rogue;
    const fall = pickHeroMotionFrame(set, "dead", 1);
    const collapse = pickHeroMotionFrame(set, "dead", 8);
    const settle = pickHeroMotionFrame(set, "dead", 24);

    expect(fall.cell).toEqual(set.motions.hit?.[0]);
    expect(collapse.cell).toEqual(set.motions.dead?.[0]);
    expect(settle.cell).toEqual(set.motions.dead?.[0]);
  });

  test("returns one-shot hero display motions to idle", () => {
    expect(heroDisplayMotion("attack", 10)).toBe("attack");
    expect(heroDisplayMotion("attack", 11)).toBe("idle");
    expect(heroDisplayMotion("skill", 12)).toBe("skill");
    expect(heroDisplayMotion("skill", 13)).toBe("idle");
    expect(heroDisplayMotion("hit", 8)).toBe("hit");
    expect(heroDisplayMotion("hit", 9)).toBe("idle");
    expect(heroDisplayMotion("dead", 99)).toBe("dead");
  });

  test("cycles walk frames by frame divider", () => {
    const frame = pickMotionFrame(testFrameSet(), "walk", 16);

    expect(frame.cell).toEqual({ x: 64, y: 20, w: 32, h: 32 });
  });

  test("maps every hero class to motion frames", () => {
    for (const cls of heroClasses) {
      const set = frameData.classes[cls];
      expect(set.sheet).toBe(classSheet[cls]);
      expect([set.sheetW, set.sheetH]).toEqual([768, 256]);
      expect(set.motions.idle?.length).toBe(4);
      expect(set.motions.walk?.length).toBe(4);
      expect(set.motions.attack?.length).toBe(4);
      expect(set.motions.skill?.length).toBe(2);
      expect(set.motions.hit?.length).toBeGreaterThanOrEqual(1);
      expect(set.motions.dead?.length).toBeGreaterThanOrEqual(1);
    }
  });

  test("uses the east-facing source row for every class motion", () => {
    for (const cls of heroClasses) {
      for (const frames of Object.values(frameData.classes[cls].motions)) {
        expect(frames?.every((cell) => cell.y === 64)).toBe(true);
      }
    }
  });

  test("new classes use dedicated runtime sheets instead of base placeholders", () => {
    for (const cls of ["knight", "ranger", "sorcerer", "paladin", "druid"] as const) {
      expect(frameData.classes[cls].sheet).toBe(`puny-${cls}`);
      expect(frameData.classes[cls].desc).not.toContain("until dedicated");
    }
  });

  test("paladin uses visible melee attack frames instead of caster light frames", () => {
    const paladin = frameData.classes.paladin;

    expect(paladin.desc).toContain("warrior");
    expect(paladin.motions.attack).toEqual(frameData.classes.knight.motions.attack);
    expect(paladin.motions.attack).not.toEqual(frameData.classes.priest.motions.attack);
  });

  test("starts death on the full-body hurt frame instead of a prone cell", () => {
    const early = pickHeroMotionFrame(frameData.classes.rogue, "dead", 0);

    expect(early.cell).toEqual(frameData.classes.rogue.motions.hit?.[0]);
  });

  test("holds dead heroes on the proper death cell", () => {
    for (const cls of heroClasses) {
      const frame = pickHeroMotionFrame(frameData.classes[cls], "dead", 99);

      expect(frame.cell).toEqual(frameData.classes[cls].motions.dead?.[0]);
      expect(frame.cell).not.toEqual(frameData.classes[cls].motions.idle?.[0]);
    }
  });

  test("camera follows the first living hero instead of a dead leader", () => {
    const state = createInitialState();
    const heroes = state.heroes.map((hero, index) => ({
      ...hero,
      hp: index === 0 ? 0 : hero.hp,
      pos: { x: index === 0 ? 0 : 1200, y: index },
    }));

    expect(cameraPosition({ ...state, heroes }).x).toBe(1200);
  });

  test("shows the boss loot target in the visible label only for bosses", () => {
    const boss = { bossTitle: "검수 파쇄자", bossLootLabel: "파쇄 무기" };
    const elite = { eliteTitle: "정예 척후병", bossLootLabel: "파쇄 무기" };

    expect(enemyLabelLines(boss, "ko")).toEqual(["검수 파쇄자", "드랍 파쇄 무기"]);
    expect(enemyLabelLines(elite, "ko")).toEqual(["정예 척후병"]);
  });
});

function advanceSeconds(seconds: number) {
  let state = createInitialState();
  for (let i = 0; i < seconds * 30; i += 1) state = step(state, 1 / 30);
  return state;
}

function testFrameSet() {
  return {
    sheet: "classes",
    sheetW: 96,
    sheetH: 64,
    motions: {
      attack: [
        { x: 0, y: 10, w: 32, h: 60 },
        { x: 32, y: 10, w: 32, h: 60 },
      ],
      skill: [
        { x: 64, y: 10, w: 32, h: 60 },
        { x: 96, y: 10, w: 32, h: 60 },
      ],
      walk: [
        { x: 0, y: 20, w: 32, h: 32 },
        { x: 32, y: 20, w: 32, h: 32 },
        { x: 64, y: 20, w: 32, h: 32 },
      ],
    },
  };
}
