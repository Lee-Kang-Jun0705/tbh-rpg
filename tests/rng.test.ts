import { describe, expect, test } from "vitest";
import { createRng, nextInt } from "../src/sim/rng";

describe("rng", () => {
  test("same seed yields the same sequence", () => {
    const a = createRng(123);
    const b = createRng(123);

    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  test("nextInt stays within bounds", () => {
    const rng = createRng(7);
    const values = Array.from({ length: 20 }, () => nextInt(rng, 3));

    expect(values.every((value) => value >= 0 && value < 3)).toBe(true);
  });
});
