import { describe, expect, test } from "vitest";
import { enemyBossVisual, enemyMotionEffect, enemyOpacity, enemyRootTransform, enemyScaleMul, enemySpriteFilter } from "../src/render/enemyVisuals";

describe("enemy visual states", () => {
  test("enemy combat motions expose distinct visible effects", () => {
    expect(enemyMotionEffect("attack")).toBe("lunge");
    expect(enemyMotionEffect("hit")).toBe("hit");
    expect(enemyMotionEffect("dead")).toBe("collapse");
    expect(enemyMotionEffect("walk")).toBe("idle");
  });

  test("attack, hit, and dead produce different root transforms", () => {
    const base = { facing: -1, motion: "attack" as const };
    expect(enemyRootTransform(base, 0)).toContain("translateX");
    expect(enemyRootTransform({ ...base, motion: "hit" }, 0)).toContain("rotate");
    expect(enemyRootTransform({ ...base, motion: "dead" }, 0)).toContain("scaleY");
  });

  test("boss visuals scale and tint by boss pattern", () => {
    const boss = { boss: true, bossPattern: "crusher", facing: -1, motion: "walk" as const };
    expect(enemyBossVisual("crusher")).toBe("crusher");
    expect(enemyScaleMul(boss)).toBeGreaterThan(1.3);
    expect(enemySpriteFilter(boss)).toContain("drop-shadow");
    expect(enemyOpacity({ motion: "dead" })).toBeLessThan(1);
  });

  test("normal enemies keep a readable outline on bright backgrounds", () => {
    const normal = { facing: -1, motion: "walk" as const };
    expect(enemySpriteFilter(normal)).toContain("contrast");
    expect(enemySpriteFilter(normal)).not.toBe("none");
  });
});
