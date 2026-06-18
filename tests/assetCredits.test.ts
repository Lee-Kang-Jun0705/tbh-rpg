import { describe, expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";

describe("free distribution asset boundary", () => {
  test("credits cover every runtime image asset", () => {
    const credits = readText("src/assets/CREDITS.md");
    const missing = runtimeAssetNames().filter((name) => !credits.includes(name));

    expect(missing).toEqual([]);
  });

  test("release notes exclude unverified non-runtime art folders", () => {
    const notes = readText("docs/release-free-distribution.md");

    expect(notes).toContain("src/render/assets.ts");
    expect(notes).toContain("src/assets/icons/");
    expect(notes).toContain("src/assets/monsters/");
    expect(notes).toContain("src/assets/bg/image2_raw/");
    expect(notes).toContain("src/assets/bg/generated/chroma/");
    expect(notes).toContain("src-tauri/icons/");
  });
});

function runtimeAssetNames(): string[] {
  const source = [readText("src/render/assets.ts"), readText("src/render/audioAssets.ts")].join("\n");
  const imports = [...source.matchAll(/"\.\.\/assets\/([^"]+?\.(?:png|wav))"/g)];
  const names = imports.map((match) => match[1]).filter((path) => !path.includes("*")).map(fileName);
  return [...new Set([...names, ...backdropNames()])].sort();
}

function backdropNames(): string[] {
  return readdirSync(fileUrl("src/assets/bg/generated/backdrops"))
    .filter((name) => name.endsWith(".png"))
    .sort();
}

function readText(path: string): string {
  return readFileSync(fileUrl(path), "utf8");
}

function fileName(path: string): string {
  return path.split("/").at(-1) ?? path;
}

function fileUrl(path: string): URL {
  return new URL(`../${path}`, import.meta.url);
}
