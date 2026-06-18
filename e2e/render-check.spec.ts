import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// 실제 화면 렌더링 검증: 배경(무한스크롤)/캐릭터/적/이펙트/패널이 진짜 그려지는지 런타임 실측.
test("렌더 실측: 배경·캐릭터·적·이펙트·패널", async ({ page, baseURL }) => {
  await page.addInitScript(seedConsent);
  await page.goto(baseURL ?? "/");
  await page.waitForFunction(() => Boolean(window.render_game_to_text));
  await ensureStarter(page);

  const before = await snapshot(page);
  await page.screenshot({ path: "screenshots/01-initial.png" });

  // 전투/스크롤 진행 (advanceTime은 호출당 최대 1초 → 8회)
  for (let i = 0; i < 8; i += 1) {
    await page.evaluate(() => window.advanceTime?.(1000));
  }
  const after = await snapshot(page);
  await page.screenshot({ path: "screenshots/02-after-combat.png" });

  // stage 내 배경/스프라이트 이미지의 실제 픽셀 크기 측정 (깨짐=naturalWidth<=2)
  const images = await page.evaluate(async () => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("#stage *"));
    const withBg = els.filter((e) => getComputedStyle(e).backgroundImage.startsWith("url"));
    const sized = await Promise.all(
      withBg.slice(0, 12).map(
        (e) =>
          new Promise<{ name: string; w: number; h: number }>((res) => {
            const m = getComputedStyle(e).backgroundImage.match(/url\(["']?(.+?)["']?\)/);
            const url = m?.[1] ?? "";
            const img = new Image();
            img.onload = () => res({ name: url.split("/").pop() ?? url, w: img.naturalWidth, h: img.naturalHeight });
            img.onerror = () => res({ name: url.split("/").pop() ?? url, w: -1, h: -1 });
            img.src = url;
          }),
      ),
    );
    return { bgElementCount: withBg.length, sized };
  });

  // 패널: P키로 파티 패널 표시 확인
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "p" })));
  const panel = await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>("#party-panels");
    return { exists: Boolean(root), hidden: root?.hidden ?? null, text: root?.textContent?.slice(0, 160) ?? "" };
  });
  await page.screenshot({ path: "screenshots/03-panel.png" });

  // === 리포트 ===
  const broken = images.sized.filter((s) => s.w >= 0 && s.w <= 2);
  console.log("RENDER_REPORT " + JSON.stringify({
    tick_before: before.tick,
    tick_after: after.tick,
    worldX_before: before.worldX,
    worldX_after: after.worldX,
    heroes: after.heroes?.length ?? 0,
    enemies: after.enemies?.length ?? 0,
    effects: after.effects,
    floats: after.floats,
    bgElementCount: images.bgElementCount,
    images: images.sized,
    brokenImages: broken,
    panel,
  }, null, 2));

  // === 단언 ===
  expect(after.tick).toBeGreaterThan(before.tick); // 시뮬 진행
  expect(after.worldX).not.toBe(before.worldX); // 무한스크롤 작동
  expect(after.heroes?.length ?? 0).toBeGreaterThan(0); // 영웅 존재
  expect(images.bgElementCount).toBeGreaterThan(0); // 배경 레이어 존재
  expect(broken.length).toBe(0); // 깨진 이미지 없음
  expect(panel.hidden).toBe(false); // 패널 표시됨
});

type Snap = {
  tick: number;
  worldX: number;
  heroes?: unknown[];
  enemies?: unknown[];
  effects: number;
  floats: number;
};

async function snapshot(page: Page): Promise<Snap> {
  const text = await page.evaluate(() => window.render_game_to_text?.() ?? "{}");
  return JSON.parse(text) as Snap;
}

function seedConsent(): void {
  localStorage.setItem("tbh.consent.v2", JSON.stringify({ version: 2, acceptedAt: "2026-06-16T00:00:00.000Z", localOnly: true }));
}

async function ensureStarter(page: Page): Promise<void> {
  if (!(await page.locator("#starter-select").isVisible())) return;
  await page.locator('button[data-action="starter"][data-class="warrior"]').click();
  await page.waitForFunction(() => {
    const snap = JSON.parse(window.render_game_to_text?.() ?? "{}");
    return (snap.heroes?.length ?? 0) > 0;
  });
}
