# TBH 스타일 데스크탑 방치형 RPG — 진행 체크포인트

> 프로젝트: `~/Desktop/tbh-rpg` (Tauri v2 + 바닐라TS + DOM 스프라이트). 화면 하단 띠에 캐릭터가 떠서 자동전투하는 방치형 RPG.
> 최종 업데이트: 2026-06-18

## 실행/빌드
- 개발: `pnpm tauri dev` (실제 WKWebView, HMR — 디버깅 시 권장)
- 빌드: `pnpm tauri build --bundles app` → `src-tauri/target/release/bundle/macos/tbh-rpg.app`
- 검증: `pnpm test` / `pnpm tsc --noEmit` / `pnpm build` / `pnpm sim:determinism`

## ✅ 완성된 것
- **투명 오버레이 셸**: 하단 띠(메인 모니터, y하단), 비활성 창 첫 클릭 포함 dock 직접 클릭, 패널 조작 시 640px 확장
- **멀티 영웅**: heroes[] (warrior/archer/mage), 클래스별 진짜 외형(rpg_classes_rgba.png 20클래스 매핑, src/render/classFrames.json)
- **아이템/장비**: 타입(무기/방어구/장신구) + 8등급 + 어픽스 옵션 (src/data/items.ts, affixes.ts, src/sim/items.ts, Entity.equipment, 드롭+자동장착)
- **스킬 20개**: 클래스별 액티브/패시브 (src/data/skills.ts, src/sim/skills.ts)
- **몬스터**: src/data/monsters.ts (슬라임/박쥐/고블린/스켈레톤/오크/데몬 등) + 종류별 타일
- **환생/진행**: types.ts 반영
- **세이브/결정성**: localStorage + 시드RNG, sim:determinism PASS
- **패널 UI 실연결**: game.ts→syncPanels 연결(이전엔 dead code였음). P/I/S 키 + 트레이 + 전역 ⌘⇧M 으로 파티/인벤토리/스킬 표시. 렌더 실측에서 마법사/전사/궁수 장비·스킬 표시 확인
- **종료/조작 보장**: 하단 dock 직접 클릭 + 전역 단축키 ⌘⇧Q(종료)·⌘⇧M(패널)·⌘⇧P(일시정지) + `set_overlay_interactive` command(패널 열 때 창 확대 640px+포커스). 트레이 불안정(#13770)과 무관하게 종료 가능. ⌘⇧Q 런타임 종료 실측 PASS
- **렌더 검증 인프라**: e2e/render-check.mjs(playwright 코어 API 직접, @playwright/test 의존성 회피). worldX 5.4→448.2(무한스크롤)·heroes3·enemies4·깨진이미지0·패널표시 실측
- 검증: tsc 0 / test 24 / build OK / sim PASS / cargo check 0 / 렌더 실측 VERDICT PASS

## 🔑 핵심 기술 교훈 (재현 주의)
- **macOS WKWebView 투명창은 완전투명(alpha 0) DOM/canvas를 합성 안 함** → DOM 요소 root에 `rgba(8,6,14,0.2+)` backing 필수. canvas drawImage는 투명창서 아예 안 보임 → **DOM 스프라이트(div + background-position)로 렌더**(src/render/domRenderer.ts).
- production 빈화면 3대 원인: ① vite `base: "./"` ② `<script crossorigin>` 제거(vite.config 플러그인) ③ 창을 LogicalSize로(PhysicalSize는 viewport 2배 버그).
- facing(좌우반전): `transform: scaleX`. 시트 바꾸면 부호 재확인 필요(현재 `facing<0 ? scaleX(-1) : scaleX(1)`).
- **단위테스트·sim ≠ 렌더 검증**: vitest/sim:determinism은 sim 코어(전투/결정성)만 본다. 화면에 실제로 그려지는지(배경/패널/이펙트)는 Playwright 런타임 실측이 필수. "테스트 24 통과"여도 패널이 dead code일 수 있음.
- **신규 모듈은 호출처 grep 필수**: panels.ts가 완성돼도 game.ts에서 syncPanels를 호출 안 하면 dead code. "파일 존재 ≠ 실행됨".
- **하단 dock은 직접 클릭 가능해야 한다**: `set_ignore_cursor_events true` 기본값은 파티/장비 버튼 클릭을 OS로 통과시킨다. 패널 확장과 전역 단축키는 보조 조작 경로로 둔다.
- **비활성 창 첫 클릭도 검증해야 한다**: 다른 앱이 전면이면 macOS 첫 클릭이 활성화만 할 수 있다. WebView/NSView 계층의 `acceptsFirstMouse:`와 실제 Finder 전면 클릭 루프를 함께 본다.
- **DMG 볼륨 구버전 잔존 주의**: `/Volumes/dmg.*/tbh-rpg.app`에서 실행된 옛 인스턴스가 살아있으면 "최신화 안 됨"으로 보인다. 배포 후 `pgrep -fl tbh-rpg`로 DMG 경로 잔존 확인.
- **에셋 파일 크기로 깨짐 단정 금지**: bg/icon이 100~244B여도 16×16 작은 타일이라 정상. PNG IHDR(naturalWidth) 실측으로만 깨짐 판정.

## 🎨 확보된 에셋 (src/assets/)
- characters/: OpenGameArt CC0 시트와 CC0 기반 로컬 변형.
- enemies/: OpenGameArt CC0 애니메이션 시트와 런타임 fallback tile.
- bg/generated/backdrops/: Image2 생성 뒤 chroma cleanup한 런타임 배경 10종.
- effects/: 프로젝트 로컬 런타임 효과 PNG. 단독 에셋팩 재배포 금지.
- 무료 배포 경계는 `src/assets/CREDITS.md`와 `docs/release-free-distribution.md`를 기준으로 한다.

## 🗺️ 남은 로드맵 (다음 세션, Codex 복구 후)
1. **전투 이펙트 렌더 연결**: 확보한 effects/ → 스킬 시전 시 표시 (domRenderer + skills events)
2. **맵/배경 적용**: [Kenney Roguelike/RPG Pack(1700타일)](https://opengameart.org/content/roguelikerpg-pack-1700-tiles), [Dungeon Crawl 32×32(3000타일)](https://opengameart.org/content/dungeon-crawl-32x32-tiles) → 하단 띠 바닥
3. ✅ **인벤토리/장비/스킬 패널 UI**: 완료(P/I/S·트레이·⌘⇧M, 렌더 실측 확인)
4. **아이템 아이콘**: [Game-icons.net](https://game-icons.net) (CC-BY) → 장비 표시 (현재 아이콘 16×16 보유, 패널/장비칸에 연결 필요)
5. ✅ **트레이 메뉴 + 전역 단축키**: 완료(종료 ⌘⇧Q·패널 ⌘⇧M·일시정지 ⌘⇧P, ⌘⇧Q 종료 실측)
6. **몬스터/클래스 확대**, 보스, 환생 UI
7. facing 최종 실측 확인

## ⚠️ 인프라 이슈
- 이번 세션 Agent/Codex API가 반복 끊김(3팀 모두 결과 미반환, 단 파일 작업은 수행됨). Codex 한도는 ~22:00 복구.
- 무료 에셋 최고 출처: Kenney.nl(40k CC0) · OpenGameArt CC0 · itch.io CC0. Game-icons.net은 CC-BY(표기).
