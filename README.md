# TBH RPG

Desktop idle RPG prototype built with Tauri and vanilla TypeScript.

## Run

- Dev server: `pnpm dev --host 127.0.0.1 --port 1420`
- Tests: `pnpm test`, `pnpm e2e`, `node e2e/render-check.mjs`
- App build: `pnpm tauri build --bundles app`

## Free Distribution

Runtime asset credits and release boundaries are tracked in
`src/assets/CREDITS.md` and `docs/release-free-distribution.md`.

The public repository is used for free app distribution and review. Until a
separate `LICENSE` file is added, source code and project-local assets are not
granted as a reusable open-source asset pack.

## macOS Install

Download the latest macOS archive from GitHub Releases, unzip it, and move
`tbh-rpg.app` to `/Applications`. The current build is not notarized, so macOS
may require right-clicking the app and choosing Open the first time.
