import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

type TauriConfig = {
  app: {
    macOSPrivateApi: boolean;
    windows: Array<Record<string, unknown>>;
  };
};

describe("mac idle overlay deployment config", () => {
  test("ships as a bottom-docked taskbar companion", () => {
    const win = tauriConfig().app.windows[0];

    expect(win).toMatchObject({
      height: 260,
      transparent: true,
      decorations: false,
      alwaysOnTop: true,
      shadow: false,
      resizable: false,
      maximizable: false,
      skipTaskbar: true,
    });
    expect(tauriConfig().app.macOSPrivateApi).toBe(true);
  });

  test("keeps a nonzero transparent-window compositor backplate", () => {
    const css = readFileSync(fileURLToPath(new URL("../src/styles.css", import.meta.url)), "utf8");

    expect(css).toContain("background: rgba(8, 6, 14, 0.04);");
  });
});

function tauriConfig(): TauriConfig {
  const path = fileURLToPath(new URL("../src-tauri/tauri.conf.json", import.meta.url));
  return JSON.parse(readFileSync(path, "utf8")) as TauriConfig;
}
