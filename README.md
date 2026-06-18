# TBH RPG

MacBook 화면 하단에 붙여 두고 작업하면서 구경하는 무료 데스크톱 방치 RPG입니다.  
전투는 자동으로 진행되고, 플레이어는 파티 편성, 장비 파밍, 룬 성장, 큐브 제작, 펫과 거래 시스템을 관리합니다.

> 비공식 팬 제작 프로토타입입니다. 원작 TBH의 "작업 화면 아래에서 돌아가는 방치 RPG" 감각을 참고했지만 공식 앱이나 공식 배포물이 아닙니다.

## Download

- Public repository: <https://github.com/Lee-Kang-Jun0705/tbh-rpg>
- Latest macOS build: <https://github.com/Lee-Kang-Jun0705/tbh-rpg/releases/tag/v0.1.1>

## Screenshots

![Gameplay overlay](docs/readme-assets/gameplay-overlay.png)

하단의 얇은 게임 영역만 사용합니다. 위쪽 빈 공간은 실제 macOS 앱에서는 사용자가 작업하던 화면이 보이는 영역입니다.

![Party and mercenary panel](docs/readme-assets/party-panel.png)

![Market and equipment panel](docs/readme-assets/market-panel.png)

![Pet panel](docs/readme-assets/pets-panel.png)

## What Kind Of Game Is This?

TBH RPG는 일반 게임 창처럼 화면 중앙을 차지하지 않습니다. macOS 데스크톱 하단에 투명 오버레이처럼 붙어서, 문서 작성이나 브라우징을 하면서도 캐릭터와 몬스터가 계속 싸우는 모습을 볼 수 있게 만든 게임입니다.

기본 상태에서는 약 260px 높이의 하단 띠로 실행됩니다. 파티, 장비, 룬, 거래소 같은 패널을 열면 조작하기 쉽도록 창이 더 크게 확장되고, 닫으면 다시 하단 방치 모드로 돌아갑니다.

## Main Features

- macOS 하단 고정 오버레이: MacBook 화면 아래쪽에 붙어서 실행되며 다른 작업을 방해하지 않습니다.
- 자동 전투와 방치 성장: 파티가 자동으로 이동, 공격, 스킬 사용, 보상 획득을 반복합니다.
- 10개 직업: 전사, 헌터, 마법사, 사제, 슬레이어, 기사, 레인저, 소서러, 성기사, 드루이드.
- 직업별 역할: 근접 탱커, 원거리 딜러, 광역 마법, 힐러, 암살, 보호, 자연 회복 등으로 파티 구성이 갈립니다.
- 파티 편성: 용병을 골드로 고용하고 원하는 슬롯에 배치할 수 있습니다.
- 원거리 전투: 헌터, 레인저, 마법 계열은 근접이 아니라 발사체와 스킬 이펙트로 공격합니다.
- 몬스터와 보스: 100개 이상의 몬스터 정의와 단계별 보스 진행, 보스 실패 후 일반 웨이브 재도전 루프가 있습니다.
- 장비 파밍: 500개 이상의 장비 템플릿, 희귀도, 세트, 각성, 옵션, 자동 장착 기준을 사용합니다.
- Cube 시스템: 분해, 제작, 강화, 합성, 각성, 장식, 명문, 연금 같은 장비 메타 성장 루프가 있습니다.
- Rune Tree와 환생: 룬 포인트로 영구 성장 효과를 올리고 장기 진행 목표를 만듭니다.
- 펫 시스템: 처음부터 주어지지 않고 몬스터 처치와 골드 조건을 채워 구매해야 합니다.
- 거래소와 우편함: 장비를 사고팔고, 거래 보상을 우편으로 받을 수 있습니다.
- 포탈과 보관함: 해금한 진행 구간으로 이동하고 장비를 보관, 잠금, 정리할 수 있습니다.
- 업적 56개: 스테이지, 난이도, 처치, 골드, 레벨, 장비, 큐브, 펫, 도전 조건을 추적합니다.
- 10개 배경 테마: 긴 스크롤에 맞춘 고품질 배경 스트립을 사용합니다.
- 무료 에셋 출처 기록: 런타임 자산 출처는 `src/assets/CREDITS.md`에 기록됩니다.

## macOS Install

1. Releases에서 `tbh-rpg-v0.1.1-macos.zip`을 다운로드합니다.
2. 압축을 풀면 `tbh-rpg.app`이 나옵니다.
3. `tbh-rpg.app`을 `/Applications`로 옮깁니다.
4. 처음 실행할 때 macOS 보안 경고가 나오면 앱을 우클릭하고 `Open`을 선택합니다.

현재 빌드는 무료 공개용 ad-hoc signed 앱이며 Apple notarization은 적용되어 있지 않습니다.

## Controls

- 하단 버튼: 파티, 장비, 스킬, 룬, 큐브, 업적, 거래, 펫, 포탈, 우편, 보관, 통계, 설정.
- `Space`: 일시정지와 재개.
- `P`, `I`, `S`, `R`, `C`, `A`, `M`, `T`, `O`, `L`, `B`, `K`: 각 패널 열기.
- `Esc`: 열린 패널 닫기.
- `Command + Shift + M`: macOS 앱에서 파티 패널 토글.
- `Command + Shift + P`: macOS 앱에서 일시정지 토글.
- `Command + Shift + ]`: 다중 모니터에서 표시 모니터 전환.
- `Command + Shift + Q`: 앱 종료.

## Development

```bash
pnpm install
pnpm dev --host 127.0.0.1 --port 1420
```

Verification commands:

```bash
pnpm test
pnpm exec tsc --noEmit
pnpm audit:assets
pnpm e2e
node e2e/render-check.mjs
pnpm app:dock
pnpm app:verify-bounds
```

Build the macOS app:

```bash
pnpm tauri build --bundles app
```

## Current Verification Snapshot

The `v0.1.1` release was checked with:

- `pnpm test`: 313 tests passed.
- `pnpm e2e`: 37 browser tests passed.
- `node e2e/render-check.mjs`: `VERDICT PASS`, `OFFSCREEN_COUNT 0 / 4`.
- `pnpm audit:assets`: `ASSET_AUDIT_PASS heroes=10 enemySheets=14 petDefs=8`.
- `cargo test`: 3 Rust tests passed.
- `pnpm app:verify-bounds`: `APP_DOCK_BOUNDS_PASS`, `bottom_gap=0`.

## Free Distribution Boundary

The public repository is used for free app distribution and review. Runtime asset credits and release boundaries are tracked in `src/assets/CREDITS.md` and `docs/release-free-distribution.md`.

Until a separate `LICENSE` file is added, this repository does not grant the source code or project-local assets as a reusable open-source asset pack.
