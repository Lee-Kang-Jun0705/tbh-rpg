import { startOverlay } from "./render/game";
import { mountConsentGate } from "./render/consent";
import { applyDocumentLocale } from "./render/i18n";
import { setOverlayInteractive } from "./render/overlayWindow";
import { localStorageStore } from "./render/state";
import "./styles.css";

function requireElement<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

function boot(): void {
  const canvas = requireElement<HTMLCanvasElement>("#game-canvas");
  const stage = requireElement<HTMLElement>("#stage");
  const hud = requireElement<HTMLElement>("#hud");
  startOverlay(canvas, stage, hud).catch(() => {
    hud.textContent = "load failed";
  });
  // 윈도우 생성 직후 setup의 배치가 비동기로 미반영될 수 있어, 로드 후 하단 띠로 재배치.
  setOverlayInteractive(false);
}

function start(): void {
  applyDocumentLocale();
  const mounted = mountConsentGate(document.body, localStorageStore(), boot);
  if (!mounted) boot();
}

window.addEventListener("DOMContentLoaded", start);
