# Sim Core Tasks

- [x] 규칙, 메모리, 참고 파일 확인
- [x] Vitest 설정과 실패 테스트 추가
- [x] 순수 TS RNG, 타입, 전투, 성장, 스폰 구현
- [x] 순수 TS tick 루프 구현
- [x] 저장소 주입형 save core 구현
- [x] 결정성 스크립트 작성
- [x] `pnpm test` 실행
- [x] `pnpm sim:determinism` 실행

## Overlay Window Fix

- [x] `lib.rs` 하단 300px 띠 배치 원인 확인
- [x] primary 모니터 전체 크기 배치로 수정
- [x] `renderer.ts` 하단 기준 좌표와 DPR 버퍼 점검
- [x] `cargo check`, `pnpm tsc --noEmit`, `pnpm build`, `pnpm test` 실행

## Class Active Skills

- [x] 기존 전투/tick/types/events 구조 확인
- [x] 실패 테스트 추가 및 확인
- [x] 클래스별 스킬 데이터 추가
- [x] 스킬 자동 시전과 tick hook 연결
- [x] 플로팅 스킬 이벤트 연결
- [x] `pnpm test`, `pnpm tsc --noEmit`, `pnpm build`, `pnpm sim:determinism` 실행

## DOM Sprite Camera Fix

- [x] 렌더 경로와 장시간 위치 드리프트 원인 확인
- [x] 장시간 저장 좌표 회귀 테스트 추가 및 실패 확인
- [x] entity/effect/float 카메라 보정 적용
- [x] render-check DOM/콘솔 진단 확장
- [x] `tsc`, `vitest`, `vite build` 검증
- [x] `render-check` 브라우저 실행 환경 확인
- [x] dev 서버 프로세스 정리

## DOM Sprite Camera Y Fix

- [x] 현재 debugOverlay/backgroundColor/y 좌표 경로 확인
- [x] cameraY 회귀 테스트 추가 및 실패 확인
- [x] cameraY 전달 및 진단 잔해 제거
- [x] `render-check`, `tsc`, `vitest`, `vite build` 검증
- [x] dev 서버 프로세스 정리

## Phase 0-A Character Motion Render Wiring

- [x] `mageFrames.json`, `frames.ts`, `classFrames.ts`, `domRenderer.ts` 구조 확인
- [x] `pickMotionFrame` 테스트 추가 및 RED 확인
- [x] `classFrames.json` motions 스키마 확장
- [x] `domRenderer.ts` motion/localTick/sheet 라우팅 배선
- [x] `frames.ts`/`classFrames.ts` dead code 정리
- [x] `render-check`, `tsc`, `vitest`, `vite build` 검증
- [x] dev 서버 프로세스 정리
- 결과: .app에서 mage가 mageFrames 시트(idle/walk/attack)로 전환 확인. render-check VERDICT PASS(OFFSCREEN 0/3)

## Phase 0-B Puny 5-Class Motion (완료)

- [x] Puny Characters(CC0, opengameart) 다운로드 → `/tmp/puny/Puny-Characters/`
- [x] 시트 구조 실측: 캐릭터당 768×256 = 24열×8행(32px), Warrior/Archer/Mage/Soldier 색상별 + Slime(480×32)
- [x] 레이아웃 확정: 8행=8방향, 열=idle/walk/sword·bow·stave attack/throw/hurt/death (출처: OGA Shade)
- [x] 측면(East/우향) 행 + idle/walk/attack 열 좌표 분석
- [x] `src/assets/characters/`에 Puny 시트 추가 + `classFrames.json` 5직업 puny 매핑(warrior=sword/archer=bow/mage·priest=stave/rogue=sword)
- [x] `assets.ts` Puny 로드 + setClassSprite puny 분기
- [x] tsc + vitest + vite build
- [x] render-check(메인 환경): OFFSCREEN 0/6, VERDICT PASS, pageErrors 0
- [x] `.app` 시각: Puny 5직업 측면(우향) walk+공격 모션 확정 — "정면 보고 진행" 문제 해결
- 최종 검증: tsc 0 / vitest 29 / sim:determinism PASS / vite build OK / Dock 앱 최신
- ⚠️ 다음 세션 조정거리: Puny 캐릭터 크기(16px 베이스)가 작게 보일 수 있음 — PLAYER_SCALE 상향 검토. 색 매핑(rogue=Soldier-Blue/priest=Mage-Red 대용)도 확정 필요

## 전체 로드맵 — TBH 수준 업그레이드 (승인된 플랜: snug-tinkering-lake.md)

- **Phase 0**: 방향별/공격 모션 — ✅ 완료 (0-A motion 배선 + 0-B Puny 5직업 측면/공격)
  - 👉 **새 세션 시작점: Phase 1 진행구조(스테이지/챕터/보스)**. types.ts `boss` 데드필드 활용, spawn.ts spawnBoss(보스 판정 stageKills 기반=rng 비소비로 결정성 보호), tick.ts ensureEnemies:26/collectRewards:158 분기, save/core.ts version++. 검증: vitest + sim:determinism PASS 최우선 + render-check.
- **Phase 1**: 진행구조(스테이지/챕터/보스) — types.ts boss 데드필드 활용
- **Phase 2**: 캐릭터 선택 + 동료 영입/편성 — 5직업 데이터 존재, roster/party
- **Phase 3**: 환생/메타(Rune Tree류) — ✅ 완료 (prestige 데드필드 활용)
- **Phase 4**: 스킬/아이템 메타(각성/세트/Cube) — ✅ 기초 완료

## Phase 1 진행구조 — 완료 (2026-06-16)

- [x] Steam 원본 TBH 기준 핵심 진행 축 확인: 3 Acts, 4 difficulty tiers, boss/chapter flow
- [x] `ProgressState` 추가: act/stage/difficulty/stageKills/bossKills
- [x] 10킬 후 단일 보스 스폰, 보스 처치 후 다음 stage/act/tier 진행
- [x] save version 3 마이그레이션 및 progress 저장/복원
- [x] HUD에 `A{act}-{stage} T{tier}`와 `BOSS`/킬 진행도 표시
- [x] 검증: targeted vitest, 전체 vitest, tsc, build, sim:determinism, render-check PASS

## 다음 루프 후보 — Steam 원본 대비 부족분

- [x] Phase 2: 캐릭터 선택 + 영입/편성 UI(현재 5직업 데이터/기본 3인 파티만 존재)
- [x] Phase 3: Rune Tree류 환생/영구 성장 UI와 효과(현재 prestige 필드만 존재)
- [x] Phase 4-A: Cube류 아이템 메타(합성/분해/제작/강화 슬롯)
- [x] Phase 4-B: 각성/세트 아이템 메타
- [x] Phase 5-A: 50+ 업적 시스템
- [x] Phase 5-B: 50+ 몬스터 타입/스폰 풀
- [x] Phase 5-C: 500+ 아이템 카탈로그
- [x] Phase 6-A: Steam Market/Trade Ship 대체 로컬 거래소
- [x] Phase 6-B: Pets/Portal/Mailbox류 원작 보조 시스템
- [x] Phase 6-C: 투명 오버레이용 고품질 크로마키 배경 10종
- [x] Phase 7-A: Cube 레벨/각인/장식/명문/연금 실제 구현
- [x] Phase 7-B: Cube Removal/Offering 실제 구현
- [x] Phase 8-A: Trading Ship 선적/대기/수금 루프 실제 구현
- [x] Phase 9-A: Rune Tree 골드 기반 다단계 성장 실제 구현
- [x] Phase 10-A: 후반 보스 다양성 + 난이도 클리어 업적 실제 구현
- [x] Phase 11-A: Rune Tree 파티/스킬/상자/오프라인 보상 실제 구현
- [x] Phase 12-A: 원작 희귀도 사다리 + 고등급 장비 업적 실제 구현
- [x] Phase 13-A: 원작 업적 세부 조건 실제 추적
- [x] Phase 14-A: 후반 보스 패턴별 전투 스킬/이펙트 실제 구현
- [x] Phase 15-A: 원작 act boss box + Nightmare no-hit 업적 실제 추적
- [x] Phase 16-A: 배경 제거 루프 강화 + 원작 10초 스테이지 클리어 업적 실제 추적
- [x] Phase 17-A: 원작 같은 아이템 명문 100회 업적 실제 추적

## Phase 2 캐릭터 선택/영입/편성 — 완료 (2026-06-16)

- [x] `RosterState` 추가: unlocked/formation
- [x] formation 순서가 실제 전투 파티와 primary player에 반영되도록 연결
- [x] save version 4 마이그레이션 및 roster 저장/복원
- [x] 파티 패널에 직업별 영입/1-3 슬롯 편성 버튼 추가
- [x] render-check에서 도적 영입 → 1번 슬롯 편성 → leader rogue 확인
- [x] 검증: roster vitest, 전체 vitest, tsc, build, sim:determinism, render-check PASS

## Phase 3 Rune Tree/환생/영구 성장 — 완료 (2026-06-16)

- [x] `RuneState` 추가: points/spent/prestige
- [x] 환생: 룬 포인트 지급, player level/exp/progress/enemies reset
- [x] 룬 구매: 포인트 소모 1회, 중복 구매 방지
- [x] 룬 효과: 공격/생명/방어/공속이 실제 파티/전투 스탯에 반영
- [x] save version 5 마이그레이션 및 runes 저장/복원
- [x] R키 Rune Tree 패널 + 환생/룬 구매 버튼 연결
- [x] render-check에서 환생 → power-root 구매 → level reset/leader power 확인
- [x] 형식뿐인 노드 방지 테스트: speed-root가 실제 attack cooldown 감소 확인
- [x] 검증: tsc, 전체 vitest 39, sim:determinism, build, render-check PASS

## Phase 4-A Cube 아이템 메타 — 완료 (2026-06-16)

- [x] `CubeState` 추가: dust/crafts/salvages/enhancements/fusions
- [x] 분해: 장착 장비 제거 + 재료 지급
- [x] 제작: 재료 소모 + 리더 지정 슬롯 장비 생성
- [x] 강화: 재료 소모 + 장비 power/stat/upgrade/name 상승
- [x] 합성: 같은 슬롯 donor 장비 소비 + target 장비 수치 상승
- [x] save version 6 마이그레이션 및 cube 저장/복원
- [x] C키 Cube 패널 + 제작/강화/합성/분해 버튼 연결
- [x] render-check에서 분해 2 → 제작 1 → 합성 1 → 강화 1 확인
- [x] 검증: tsc, 전체 vitest 44, sim:determinism, build, render-check PASS

## Phase 4-B 각성/세트 아이템 메타 — 완료 (2026-06-16)

- [x] `ItemSetId`, `setId`, `awakened` 필드 추가
- [x] 희귀 이상 장비에서 세트 장비 생성 가능
- [x] 2피스/3피스 세트 보너스가 `equipmentStats()`에 실제 반영
- [x] Cube 각성: 재료 소모 + 장비 awakened/name/power/stat 상승
- [x] save version 7 마이그레이션
- [x] Cube 패널에 각성 버튼과 세트/각성 표시 연결
- [x] render-check에서 각성 1회와 awakened 장비 상태 확인
- [x] 검증: tsc, 전체 vitest 47, sim:determinism, build, render-check PASS

## Phase 5-A 업적 시스템 — 완료 (2026-06-16)

- [x] 원작 Steam 업적 수 기준 확인: 56개
- [x] `AchievementState` 추가: unlocked/kills/bossKills/goldEarned/maxLevel
- [x] 전투 보상 수집 시 처치/보스/골드/최고레벨 누적
- [x] 56개 업적 정의: 진행/처치/레벨/골드/보스/영입/Rune/Cube/세트/각성
- [x] 저장 version 8 마이그레이션 및 achievements 저장/복원
- [x] A키 업적 패널 추가: 56개 목록과 완료/잠김 표시
- [x] render-check에서 업적 DOM 56개, 해금 22개, 핵심 6개 해금 확인
- [x] 검증: tsc, 전체 vitest 51, sim:determinism, build, render-check PASS

## Phase 5-B 50+ 몬스터 타입/스폰 풀 — 완료 (2026-06-16)

- [x] 기존 6종 몬스터 정의가 원작 50+ 기준에 미달함을 테스트로 고정
- [x] 9개 몬스터 가문 × 6개 변종 = 54종 정의
- [x] 각 변종에 minLevel/hpMul/powerMul/speedMul 차등 적용
- [x] 고레벨 `spawnEnemy()`가 20종 이상을 실제 스폰하는지 테스트
- [x] 기본 적 타일 0/1도 enemyTiles에 명시 로드
- [x] render-check에서 새 몬스터 풀 렌더, 이미지 로드, offscreen 0 확인
- [x] 검증: tsc, 전체 vitest 53, sim:determinism, build, render-check PASS

## Phase 5-C 500+ 아이템 카탈로그 — 완료 (2026-06-16)

- [x] 기존 랜덤 조합만으로는 500+ 아이템 카탈로그 증거가 약함을 테스트로 고정
- [x] 11개 장비 타입 × 8개 등급 × 6개 테마 = 528개 `itemCatalog` 추가
- [x] `makeItem()`이 카탈로그 템플릿을 실제 선택하고 `templateId` 저장
- [x] 드롭/Cube 제작 아이템 이름에 카탈로그 테마 반영
- [x] 카탈로그 ID 중복 없음 및 생성 아이템 templateId 검증
- [x] render-check에서 카탈로그 테마 아이템명, Cube 경로, 장비 표시 확인
- [x] 검증: tsc, 전체 vitest 55, sim:determinism, build, render-check PASS

## Phase 6-A Steam Market/Trade Ship 대체 로컬 거래소 — 완료 (2026-06-16)

- [x] Steam 외부 연동은 로컬 클론 범위 밖이므로 대체 로컬 거래소로 범위 확정
- [x] `MarketState` 추가: listings/bought/sold/refreshed
- [x] 거래소 갱신: 카탈로그 기반 오퍼 4개 생성
- [x] 구매: 골드 차감 + listing 제거 + 구매품 우편함 배송
- [x] 판매: 장착 장비 제거 + 골드 지급 + 판매 카운터 증가
- [x] save version 9 마이그레이션 및 market 저장/복원
- [x] M키 거래소 패널 + 갱신/구매/판매 버튼 연결
- [x] render-check에서 갱신 1, 구매 1, 판매 1, templateId 오퍼 확인
- [x] 검증: tsc, 전체 vitest 59, sim:determinism, build, render-check PASS

## Phase 6-B Pets/Portal/Mailbox 보조 시스템 — 완료 (2026-06-16)

- [x] `PetState` 추가: 몬스터 가문별 실제 처치 수 누적
- [x] 펫 5종 해금 조건과 영구 패시브 보너스가 전투 스탯에 반영
- [x] `PortalState` 추가: 보스 처치 완료 스테이지 기록
- [x] 포탈 이동: 해금된 스테이지로 이동, 적 초기화, 이동 카운트 증가
- [x] `MailboxState` 추가: 거래소 구매품 배송/수령/수신 확인
- [x] 우편 수령: 아이템 자동 장착, claimed 표시, 수령 카운트 증가
- [x] save version 10 마이그레이션 및 pets/portal/mailbox 저장/복원
- [x] T/O/L키 패널 + 포탈 이동/우편 수령 버튼 연결
- [x] render-check에서 펫 5카드, 펫 해금 2종, 포탈 13개, 우편 수령 1회 확인
- [x] 검증: tsc, 전체 vitest 63, sim:determinism, build, render-check PASS

## Phase 6-C 투명 오버레이 배경 — 완료 (2026-06-16)

- [x] 기존 무료 타일 배경 의존 제거
- [x] 크로마키 기반 10개 테마 스트립 생성: 유적/묘지/숲/화산/설원/사막/도서관/해안/수정동굴/상아성채
- [x] 초록 배경을 알파 0으로 제거하고 단일 월드 스트립으로 렌더
- [x] 땅/배경이 따로 노는 문제 제거: 별도 ground 레이어는 투명 placeholder 처리
- [x] 전체 오버레이 배경색 제거: canvas/body/stage 투명 유지
- [x] seam/green/top-edge/alpha 자동 검수: `pnpm audit:bg` green_left 0, edge_diff 0, top_contact 0, ground max_alpha 0
- [x] render-check: `volcanic-forge` 실제 테마 매칭, 이미지 깨짐 0, OFFSCREEN 0, VERDICT PASS

## Phase 7-A Cube 레벨/각인/장식/명문/연금 — 완료 (2026-06-16)

- [x] `CubeState`에 level/engravings/decorations/inscriptions/alchemies/alchemyGold 추가
- [x] Cube 작업 카운터 기반 레벨 상승이 실제 상태와 패널에 반영
- [x] 각인/장식/명문: 장비별 1회 제한, 재료 소모, 슬롯별 추가 스탯 부여
- [x] 추가 옵션이 `equipmentStats()`와 `itemScore()`에 합산되어 실제 전투 스탯에 반영
- [x] 연금: 장착 장비 제거 + 골드 지급 + 누적 연금 가치 기록
- [x] save version 11 마이그레이션 및 장비 옵션 deep clone 저장/복원
- [x] C키 Cube 패널 + 신규 버튼 4종 + 아이템 옵션 라벨/합산 스탯 표시
- [x] render-check에서 각인/장식/명문/연금/레벨 상승 readback 확인
- [x] 검증: tsc, 전체 vitest 68, sim:determinism, build, render-check PASS

## Phase 7-B Cube Removal/Offering — 완료 (2026-06-16)

- [x] `CubeState`에 extractions/offerings/offeringGold 추가
- [x] Removal: Cube Lv 10+, 1000G 소모, 장비의 각인/장식/명문 중 1개 제거
- [x] 제거 후 옵션 스탯이 `equipmentStats()`에서 빠지는지 테스트로 확인
- [x] Offering: Cube Lv 20+, 3000G 소모, 지정 슬롯 보상 장비 생성
- [x] Cube 레벨 계산을 작업량/연금/봉헌 기반으로 갱신
- [x] save version 12 마이그레이션
- [x] C키 Cube 패널 + 옵션별 제거 버튼 + 슬롯별 봉헌 버튼 연결
- [x] render-check에서 제거/봉헌/레벨 상승/보상 장비 readback 확인
- [x] 검증: tsc, 전체 vitest 70, sim:determinism, build, render-check PASS

## Phase 8-A Trading Ship 선적/대기/수금 — 완료 (2026-06-16)

- [x] 기존 즉시 판매만으로는 원작 Trading Ship 선적 흐름이 부족함을 확인
- [x] `MarketState`에 shipListings/listed/collected 추가
- [x] 선적: 장착 장비 제거, player listing 생성, 즉시 골드 지급 없음
- [x] 도착: `readyTick` 이후 수금 버튼으로 골드 지급, shipListings 제거
- [x] 기존 즉시 판매/구매/우편 배송 흐름과 충돌 없이 공존
- [x] save version 13 마이그레이션 및 선적 장비 옵션 deep clone 보존
- [x] M키 거래소 패널에 선적 대기/도착 상태, 수금 버튼, 선적 버튼 연결
- [x] render-check에서 선적→대기 tick 진행→수금 readback 확인
- [x] 검증: tsc, 전체 vitest 72, sim:determinism, build, render-check PASS

## Phase 9-A Rune Tree 골드 기반 다단계 성장 — 완료 (2026-06-16)

- [x] 기존 4개 단일 포인트 룬이 원작 장기 Rune Tree 대비 얕음을 확인
- [x] `RuneState`에 ranks/goldSpent 추가
- [x] 황금맥/현자의 길/검술 교본/철의 맹세 다단계 골드 룬 추가
- [x] gold/exp 룬 보너스가 전투 보상에 실제 곱해지도록 연결
- [x] 전투 스탯 룬 rank가 파티 스탯에 실제 반영
- [x] save version 14 마이그레이션 및 ranks/goldSpent 저장/복원
- [x] R키 Rune Tree 패널 8노드/랭크/골드 비용 UI 연결
- [x] render-check에서 gold-vein/sage-path 구매 readback 확인
- [x] 배경 재발 방지 감사 추가: `pnpm audit:bg`
- [x] 검증: tsc, 전체 vitest 74, sim:determinism, build, render-check PASS

## Phase 10-A 후반 보스 다양성 + 난이도 업적 — 완료 (2026-06-16)

- [x] 기존 보스가 4티어 전체에서 act/stage 기반 6종 반복에 가까움을 확인
- [x] 3 Act × 10 Stage × 4 Tier = 120개 진행 지점별 고유 bossId/title 생성
- [x] 8개 보스 패턴 추가: 파쇄자/결투자/철벽/저격수/돌격대장/주술사/약탈자/문지기
- [x] 보스 패턴이 HP/공격/방어/사거리/이동속도/공격쿨에 실제 반영
- [x] 보스 라벨 DOM 렌더 추가: `T1 A1-1 새벽 파쇄자` 등 화면 표시
- [x] 56개 업적 수 유지하면서 T1~T4 난이도 클리어 업적 추가
- [x] render-check에서 bossId/bossTitle/bossPattern/라벨 readback 확인
- [x] 검증: `pnpm audit:bg`, tsc, 전체 vitest 78, sim:determinism, build, render-check PASS

## Phase 11-A Rune Tree 파티/스킬/상자/오프라인 보상 — 완료 (2026-06-16)

- [x] 기존 Rune Tree 후속 브랜치가 이름만 있고 실제 파티/스킬/상자/오프라인 루프가 없음을 확인
- [x] 파티 헌장 룬: 실제 파티 크기 3→5 확장, 4/5번 편성 슬롯과 전투 heroes 배열 반영
- [x] 스킬 교본 룬: 액티브 스킬 슬롯 1→3 확장, 실제 자동 시전 로테이션과 스킬 패널 동기화
- [x] 상자 감지 룬: 적/보스 처치 기반 상자 누적, 상자 열기 보상과 R 패널 버튼 연결
- [x] 오프라인 장부 룬: tick 기반 골드/EXP 수령, 저장/복원 가능한 `RewardState` 추가
- [x] save version 15 마이그레이션 및 reward/rune/roster 상태 보존 테스트 추가
- [x] 배경 제거 루프 추가: `pnpm bg:refine` → `pnpm audit:bg`, 10개 테마 top edge 접촉 제거
- [x] render-check에서 5인 파티, skillSlots 3, 상자 open, offline claim, 기존 Cube/Market/Boss 회귀 확인
- [x] 검증: `pnpm bg:refine && pnpm audit:bg`, tsc, 전체 vitest 82, sim:determinism, build, render-check PASS

## Phase 12-A 원작 희귀도 사다리 + 고등급 장비 업적 — 완료 (2026-06-16)

- [x] 기존 8등급 한국어 자체 체계가 원작 Common~Cosmic 10등급과 다름을 확인
- [x] 새 생성/카탈로그는 Common, Uncommon, Rare, Legendary, Immortal, Arcana, Beyond, Celestial, Divine, Cosmic 10등급 사용
- [x] 기존 한국어 등급 저장 장비는 legacy rank로 salvage/alchemy/set/affix 호환
- [x] 등급별 powerMult/affix count/scale/drop cut 확장, Cosmic은 실제 7 affix 생성 가능
- [x] 56개 업적 수 유지하면서 Immortal/Arcana/Beyond/Celestial/Divine/Cosmic 장비 착용 업적 추가
- [x] render-check에서 거래소/우편 아이템 rarity가 original tier로 생성되는지 readback 확인
- [x] 검증: `pnpm audit:bg`, tsc, 전체 vitest 84, sim:determinism, build, render-check PASS

## Phase 13-A 원작 업적 세부 조건 실제 추적 — 완료 (2026-06-16)

- [x] 기존 56개 업적이 숫자는 맞지만 일부가 제작/분해 1회 같은 내부용 조건에 가까움을 확인
- [x] 일반 상자/보스 상자 보유와 개봉 수를 분리 저장하고 `10 Normal Boxes`, `10 Boss Boxes`형 조건 추가
- [x] Cube 합성 최고 등급 rank, 장식/각인/명문 최고 tier를 영구 기록
- [x] Cube Lv50, Immortal급 합성, 장식/각인/명문 T5 업적을 실제 상태 기반으로 평가
- [x] Normal 3-10 Last Stand, Hell 3-10 Solo, Torment 3-10 2인 이하 클리어를 보스 처치 순간 기준으로 기록
- [x] save version 16 마이그레이션 및 rewards/cube/achievements 저장 보존 테스트 갱신
- [x] 검증: tsc, 전체 vitest 86 PASS

## Phase 14-A 후반 보스 패턴별 전투 스킬/이펙트 — 완료 (2026-06-16)

- [x] 기존 보스 패턴이 수치/라벨 중심이고 패턴별 실제 전투 효과가 약함을 확인
- [x] crusher/duelist/sniper/rusher/hexer는 추가 피해, 광역/원거리/넉백/저주형 효과 적용
- [x] bulwark/reaver/warden은 재생/흡혈/보호 파동형 회복 효과 적용
- [x] boss_* `SkillEvent`를 발생시켜 floating text와 DOM effect가 실제 화면에 뜨도록 연결
- [x] render-check에서 보스 라벨뿐 아니라 boss_* 이벤트 readback까지 검수
- [x] 검증: `pnpm bg:refine`, `pnpm audit:bg`, tsc, 전체 vitest 88, sim:determinism, build, render-check PASS

## Phase 15-A 원작 act boss box + no-hit 업적 — 완료 (2026-06-16)

- [x] Steam 업적 기준 확인: `Open 10 act boss boxes`, `Clear Nightmare 3-10 act boss without getting hit`
- [x] `RewardState`에 act boss 상자 보유/개봉 수를 일반/스테이지 보스 상자와 분리 저장
- [x] stage 10 보스 처치 보상은 act boss box로 기록하고, 상자 개봉은 Act → Stage → Normal 우선순위 적용
- [x] 보스가 실제 영웅 HP를 깎았을 때만 `bossDamageTaken`을 기록하고 보스 스폰/처치 시 리셋
- [x] 56개 업적 수 유지: 내부형 roster 업적과 최상위 골드 마일스톤을 원작형 act boss box/no-hit으로 교체
- [x] R 패널 상자 요약에 `N/B/A` 타입별 상자 수 표시
- [x] 검증: `pnpm audit:bg`, tsc, 전체 vitest 90, sim:determinism, build, render-check PASS, R 패널 스크린샷 확인

## Phase 16-A 배경 제거 루프 강화 + 10초 클리어 업적 — 완료 (2026-06-16)

- [x] 배경 감사 기준 강화: green/top뿐 아니라 `bottom_contact 0`, `dense_bottom_rows 0`, opaque ratio까지 검사
- [x] `bg:refine`를 상단 스케일 절단 대신 하단 플랫폼/전폭 실내 배경판 제거 마스크 루프로 변경
- [x] 10개 backdrop와 ground 모두 강화 감사 통과: 하단 접촉 0, ground max_alpha 0
- [x] `ProgressState.stageStartedTick` 추가 및 보스 클리어 시 다음 스테이지 시작 tick 저장
- [x] 원작형 `In the Blink of an Eye` 업적 추가: 300 tick(10초) 이내 스테이지 보스 처치 시 기록
- [x] 56개 업적 수 유지: 고급 골드 마일스톤 1개를 원작형 10초 클리어 업적으로 교체
- [x] save version 18 마이그레이션 및 progress/achievement 저장 보존 테스트 갱신
- [x] 검증: `pnpm bg:refine && pnpm audit:bg`, tsc, 전체 vitest 91, sim:determinism, build, render-check PASS, 인앱 브라우저 A 패널 readback 확인

## Phase 17-A 원작 같은 아이템 명문 100회 업적 — 완료 (2026-06-16)

- [x] Steam 공식 업적 기준 확인: `Obsession? No, Dedication.` / `Attempt inscription 100 times on the same item.`
- [x] 기존 명문이 장비별 1회 제한이라 원작 같은 아이템 반복 업적을 만족할 수 없음을 확인
- [x] 명문만 같은 아이템 재시도/덮어쓰기 허용, 각인/장식 1회 제한은 유지
- [x] `Item.inscriptionAttempts`와 `CubeState.bestSameItemInscriptions`로 같은 item id 누적을 저장
- [x] 56개 업적 수 유지: generic boss 100회 마일스톤을 원작형 `Obsession? No, Dedication.`으로 교체
- [x] save version 19 마이그레이션 및 cube/item 저장 보존 테스트 갱신
- [x] 검증: `pnpm audit:bg`, tsc, 전체 vitest 92, sim:determinism, build, render-check PASS, 인앱 브라우저 A 패널 readback 확인

## Phase 18-A 원작 The Perfectionist 업적 + 2/2/2 장비 옵션 — 완료 (2026-06-16)

- [x] Steam 공식 업적 기준 확인: `The Perfectionist` / all equipped gear decoration/engraving/inscription 2/2/2 slots
- [x] 기존 Cube 옵션이 1회 저장이라 2/2/2 완성 조건을 표현할 수 없음을 테스트로 재현
- [x] `Item.engravingCount`, `decorationCount`, `inscriptionCount`를 추가하고 구버전 옵션은 1/2로 읽도록 처리
- [x] 각인/장식은 2칸까지 누적, 명문은 2칸 이후에도 같은 아이템 시도 횟수만 누적되도록 보완
- [x] 장비 카드/추출 버튼에 `각인 2/2`, `장식 2/2`, `명문 2/2` 진행도 표시
- [x] 56개 업적 수 유지: generic boss 50회 마일스톤을 원작형 `The Perfectionist`로 교체
- [x] save version 20 마이그레이션 및 cube/item 저장 보존 테스트 갱신
- [x] 검증: `pnpm audit:bg`, `pnpm tsc --noEmit`, 전체 vitest 93, `pnpm sim:determinism`, `pnpm build`, render-check PASS, 인앱 브라우저 A 패널 readback 확인

## Phase 19-A Steam 공식 업적명/기존 시스템 업적 대조 보완 — 완료 (2026-06-16)

- [x] Steam 공식 56개 업적 목록 재수집 및 현재 `achievementDefs`와 대조
- [x] generic 진행/처치/성장/보스/환생/저골드 업적을 공식명 기반 stage/kill/level/gold/difficulty 업적으로 교체
- [x] 기존 구현 상태값으로 판정 가능한 공식 업적 추가: Bat pet, Priest hero, Trading Ship listing, Cube 10, 연금 1K/1M, 봉헌, 추출, 4영웅 Lv50
- [x] Tier 1 장식/각인/명문 업적과 Tier 5 공식명(`Decoration is an Art`, `Outshining Jewels`, `Etched into the Soul`) 반영
- [x] 액세서리 제작 업적을 위해 `CubeState.craftedAccessories`, `bestCraftedAccessoryRank`를 저장하고 craft accessory 시 갱신
- [x] 56개 업적 수 유지: generic `보스/환생/성장 5/골드 100/Immortal 장비` 카드 제거 확인
- [x] save version 21 마이그레이션 및 cube/achievement 저장 보존 테스트 갱신
- [x] 검증: `pnpm audit:bg`, `pnpm tsc --noEmit`, 전체 vitest 96, `pnpm sim:determinism`, `pnpm build`, render-check PASS, 인앱 브라우저 A 패널 공식 업적 readback 확인

## Phase 20-A stage/difficulty/gear obtain 업적 영구 이력화 — 완료 (2026-06-16)

- [x] 공식 stage/difficulty clear가 bossKills 추정치로 열리던 문제를 테스트로 재현
- [x] `AchievementState.clearedStages`, `clearedDifficulties`, `obtainedRarities` 추가
- [x] 보스 처치 보상 수집 시 진행 전 `difficulty-act-stage`를 기록하고, act 3-10 클리어 시 해당 difficulty clear 기록
- [x] 고등급 장비 업적은 현재 착용 장비를 평가 시 영구 획득 이력으로 흡수한 뒤 이력 기준으로 판정
- [x] 기존 저장의 unlocked 업적은 보존하면서 새 이력 필드는 정규화/저장되도록 save version 22 반영
- [x] 검증: `pnpm audit:bg`, `pnpm tsc --noEmit`, 전체 vitest 98, `pnpm sim:determinism`, `pnpm build`, render-check PASS, 인앱 브라우저 A 패널 공식 업적/no generic readback 확인

## Phase 21-A Steam gear obtain 경로 확장 — 완료 (2026-06-16)

- [x] Steam `Obtain ... grade gear` 업적이 착용 장비 관찰만으로는 우편/구매/미장착 드랍 획득을 놓칠 수 있음을 테스트로 재현
- [x] `recordObtainedItem` 헬퍼 추가: 아이템 rarity를 `AchievementState.obtainedRarities`에 중복 없이 누적
- [x] 우편 도착(`addMailboxItem`)과 레거시 우편 수령(`claimMailboxMessage`) 모두 장비 획득 이력 기록
- [x] Cube 제작/봉헌으로 생성된 장비와 전투 드랍 장비도 착용 여부와 무관하게 획득 이력 기록
- [x] 거래소 구매품은 우편 도착 경로를 통해 고등급 장비 획득 이력에 즉시 반영
- [x] 검증: `pnpm audit:bg`, `pnpm tsc --noEmit`, 전체 vitest 99, `pnpm sim:determinism`, `pnpm build`, render-check PASS, 인앱 브라우저 A 패널 공식 장비 업적/no generic readback 확인

## Phase 22-A 배경 제거 QC + 상자 장비 보상 루프 — 완료 (2026-06-16)

- [x] 기존 `audit:bg`가 하단 플랫폼 조각과 어두운 edge chroma seam을 놓치는 문제를 RED로 재현
- [x] `audit_background_alpha.py`에 `lower_strong_rows`, `lower_strong_width`, `edge_chroma` 기준 추가
- [x] `refine_background_alpha.py`를 하단 바닥판 알파 페이드 제거와 양끝 edge chroma 제거 방식으로 보완
- [x] 10개 generated backdrop 재정제: 바닥판/ground 분리감 제거, ground layer는 `max_alpha=0` 유지
- [x] 원작형 상자 루프 보완: normal/boss/act boss box 개봉 시 장비 생성, 자동장착, 획득 rarity 이력 기록
- [x] 검증: `pnpm bg:refine && pnpm audit:bg`, `pnpm tsc --noEmit`, 전체 vitest 100, `pnpm sim:determinism`, `pnpm build`, render-check PASS, 인앱 브라우저 backdrop/floorOpacity/error readback 확인

## Phase 23-A 보스 패턴별 전용 FX 스프라이트 — 완료 (2026-06-16)

- [x] `boss_*` 이벤트가 일부 같은 sprite를 공유해 화면 차별화가 약한 문제를 테스트로 재현
- [x] 기존 effect asset 중 미연결 파일(`slash_thin`, `spark_line`, `light_orb`, `trail`, `swirl`, `rune`) 로드 추가
- [x] crusher/duelist/bulwark/sniper/rusher/hexer/reaver/warden 8패턴을 8개 고유 FX sprite로 매핑
- [x] DOM effect 크기/회전/duration 메타를 새 sprite까지 확장
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 101, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check PASS, `screenshots/11-boss.png` 확인

## Phase 24-A Rune Tree 후반 전리품 브랜치 — 완료 (2026-06-16)

- [x] Rune Tree 후반 노드가 12개에서 멈춰 전리품/희귀도/보스 보상 성장축이 비어 있음을 테스트로 재현
- [x] `treasure-map`, `star-chart`, `boss-contract` 골드 룬 추가: 전리품 드랍률, 희귀도 보정, 보스 상자 진행 보너스
- [x] 전투 드랍, 상자 아이템, 보스 상자 진행에 새 룬 보너스를 실제 반영
- [x] R 패널 표기와 15개 룬 카드 밀도 보완: 1728x200 검수에서 패널 overflow 없이 표시
- [x] render-check가 새 룬 3종 구매/효과/패널 fit을 직접 검증하도록 확장
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 104, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check PASS, `screenshots/04-runes.png` 확인

## Phase 25-A 보상 결과 히스토리 + 화면 피드 — 완료 (2026-06-16)

- [x] 상자/거래/우편 보상이 실제 지급돼도 최근 획득 결과가 저장/화면에 남지 않는 문제를 RED로 재현
- [x] `RewardState.history`와 공용 reward log 헬퍼 추가, save version 23 반영
- [x] 상자 개봉, 오프라인 수령, 거래소 구매/판매, 선적 등록/수금, 우편 도착/수령 결과를 최대 8개까지 저장
- [x] 좌상단 최근 3개 보상 피드 추가: 패널 전환 없이 장비명/희귀도/골드 결과 확인
- [x] render-check가 reward feed 표시/가로 잘림 여부까지 검증하도록 확장
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 104, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check PASS, `screenshots/08-mailbox.png` 확인

## Phase 26-A 후반 진행 목표 압축 UI — 완료 (2026-06-16)

- [x] 후반 진행 목표가 업적 카드 나열에 묻혀 다음 보스/전체 보스/다음 장비 등급 우선순위가 약한 문제를 RED로 재현
- [x] `visibleGoals` 순수 로직 추가: 다음 보스, 120보스 진행, 다음 장비 등급, 업적/Cube 목표를 압축 계산
- [x] 상단 3개 목표 칩 추가: 진행 바와 짧은 목표 문구로 장기 목표를 상시 표시
- [x] 열린 우측 패널과 목표 칩이 겹치지 않도록 배치 보정
- [x] render-check가 goal feed 3개 표시와 패널 겹침 방지까지 검증하도록 확장
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 106, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check PASS, `screenshots/08-mailbox.png` 확인

## Phase 27-A Steam v1.00.13 Act Boss chest 게이트 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Hotfix - ver 1.00.13`의 Act Boss chest 수령 전 다음 Act Boss battle 금지 항목을 기준으로 현재 누락 동작 확인
- [x] `step waits for act boss chest before next act boss` RED 테스트 추가: 상자 보유 중 보스 스폰 금지, 상자 개봉 후 보스 스폰
- [x] `hasPendingActBossChest` 공용 게이트 추가 후 tick 스폰 로직과 HUD 상태 문구(`ACT 상자 대기`)를 같은 기준으로 연결
- [x] render-check에 act boss gate 시나리오 추가: 대기 HUD/보스 0 → 상자 열기 → BOSS/보스 1 readback
- [x] 배경 제거 루프 재검수: `BACKGROUND_ALPHA_PASS themes=10 grounds=10`, `green_left/top_contact/bottom_contact/lower_strong/edge_chroma=0`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 108, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 `http://127.0.0.1:1420/` 새로고침 확인

## Phase 28-A Steam v1.00.13 Alchemy 골드 Rune buff 표시 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Hotfix - ver 1.00.13`의 Alchemy 골드 floating text가 Rune buff 전 값으로 보이던 문제를 기준으로 현재 누락 확인
- [x] `alchemyEquipped applies gold rune bonus to its visible gold` RED 테스트 추가: 실제 지급액, `cube.alchemyGold`, 표시 이벤트가 같은 보정값인지 검증
- [x] 연금 골드에 `gold-vein` 계열 Rune 보너스를 적용하고 `+nG` 이벤트를 같은 계산값에서 생성
- [x] 즉시 액션(`cubeAlchemy`)도 combat tick처럼 새 이벤트가 있을 때 DOM floating text/FX를 수집하도록 `updateState` 보완
- [x] render-check에 `alchemyVisual.pass=true` 추가: 연금 직후 DOM `.dom-float`에 `+gainedG` 표시 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 109, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 새로고침 확인

## Phase 29-A Steam v1.00.13 reconnect invalid chest 방지 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Hotfix - ver 1.00.13`의 재접속 시 invalid chest 과다 수령 수정 항목을 기준으로 현재 저장/로드 누락 동작 확인
- [x] 저장 파일에 죽은 보스가 남아 있으면 로드 후 첫 tick에서 stale reward/chest를 다시 받을 수 있음을 RED 테스트로 재현
- [x] `deserialize` 마이그레이션에서 dead enemy를 제거해 재접속 후 stale corpse 보상 재처리를 차단
- [x] `normalizeRewards`가 `chestProgress` 정수부를 버리고 fractional 값만 유지하도록 보완
- [x] corrupted/legacy chest 진행도에서 즉시 과다 상자가 나오지 않도록 save version 24 반영
- [x] 배경 제거 루프 재검수: `BACKGROUND_ALPHA_PASS themes=10 grounds=10`, `green_left/top_contact/bottom_contact/lower_strong/edge_chroma=0`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 111, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 새로고침 확인

## Phase 30-A Steam v1.00.13 legacy 비합성 장비 옵션 적용 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Hotfix - ver 1.00.13`의 non-synthesizable legacy equipment에도 Decoration/Engraving/Inscription 적용 항목을 다음 누락 후보로 확정
- [x] `synthesizable:false` legacy 장비가 합성은 되지 않고 Cube 옵션은 받을 수 있어야 함을 RED 테스트로 재현
- [x] `Item.synthesizable` 저장 필드와 `isSynthesizableItem` 판정 추가
- [x] `fuseEquipped`는 target/donor가 모두 합성 가능할 때만 실행되도록 제한
- [x] 각인/장식/명문은 비합성 장비에서도 재료/슬롯 조건만 만족하면 계속 적용되도록 보존
- [x] Cube 패널에 `비합성` 라벨 표시, 합성 버튼 비활성, 옵션 버튼 활성 상태를 같은 판정으로 연결
- [x] render-check에 legacy save 로드 시나리오 추가: `legacyCubeAction.pass=true`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 112, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 새로고침 확인

## Phase 31-A Steam Market 선적 슬롯/간격 제한 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update & Steam Market Reopening Schedule`의 Market listing 제한 항목 확인: 4 slots, new item listing interval 8 hours per slot
- [x] 기존 로컬 Trade Ship이 활성 선적 수와 슬롯별 재등록 간격을 제한하지 않음을 RED 테스트로 재현
- [x] `MarketState.shipSlotReadyTicks`와 `MarketListing.shipSlot` 추가, save version 25 반영
- [x] `listEquippedOnShip`은 비어 있고 cooldown이 지난 4개 슬롯 중 하나가 있을 때만 선적하도록 제한
- [x] 수금 후에도 해당 슬롯은 8시간 tick 전까지 재사용되지 않도록 보존
- [x] Market 패널에 `슬롯 n/4`, 다음 선적 가능 상태, `S1~S4` 선적 라벨 표시
- [x] render-check에 시장 슬롯 UI readback 추가: `marketAction.slotUi.pass=true`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 113, `pnpm sim:determinism`, `pnpm audit:bg`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 새로고침 확인

## Phase 32-A Steam v1.00.12 우편함 갱신 쿨다운 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`의 Mailbox refresh cooldown 10s→5s 및 즉시 갱신 항목 확인
- [x] 기존 우편함 수신이 쿨다운 없이 무제한 증가하고 마지막 수신 tick을 저장하지 않음을 RED 테스트로 재현
- [x] `MailboxState.lastRefreshTick`, `mailboxRefreshCooldownTicks`, `mailboxRefreshWait` 추가, save version 26 반영
- [x] 첫 수신은 즉시 가능, 이후 5초 tick 전에는 `refreshMailbox`가 상태를 변경하지 않도록 제한
- [x] 우편함 패널에 `즉시 가능`/`다음 nT`, 버튼 `대기 nT` disabled 상태 표시
- [x] 배경 제거 반복 루프 명령 `pnpm bg:loop` 추가: 정제→감사를 최대 3회 반복하고 `BACKGROUND_LOOP_PASS` 출력
- [x] render-check에 우편함 쿨다운 UI readback 추가: `mailboxAction.cooldown.pass=true`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 114, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`, 인앱 브라우저 우편함 패널 readback

## Phase 33-A Steam v1.00.12 Act Boss Chest 액세서리 보상 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`의 Act Boss Chest 액세서리 보상 누락/슬롯 확률 항목 확인
- [x] Nightmare 2-10, Hell 1-10/3-10, Torment 1-10/2-10/3-10 계열이 낮은 RNG 롤에서 무기만 뽑히는 문제를 RED 테스트로 재현
- [x] Act Boss Chest 전용 슬롯 선택 추가: 공지 대상 단계는 accessory chance를 높이고 나머지 슬롯은 weapon/armor로 분배
- [x] render-check에 Act Boss Chest 액세서리 지급 시나리오 추가: `actBossAccessory.pass=true`
- [x] 배경 제거 루프 재검수: `pnpm bg:loop`에서 `BACKGROUND_ALPHA_PASS themes=10 grounds=10`, `BACKGROUND_LOOP_PASS attempts=1`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 115, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`

## Phase 34-A Steam v1.00.12 보유 상자 우편함 이전 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`의 `Chests you currently own will be moved to your Mailbox` 항목 확인
- [x] v1.00.12 이전 save의 보유 normal/boss/act boss 상자가 rewards에 그대로 남는 문제를 RED 테스트로 재현
- [x] `MailboxMessage.chests` payload 추가: `N/B/A` 수량을 우편 메시지로 보존
- [x] save version 27 마이그레이션 추가: `version < 27` 보유 상자를 우편함으로 이전하고 rewards 보유 수량은 0으로 정리
- [x] 우편 수령 시 상자 수량을 rewards로 복구하고 reward history에 `상자 우편 수령` 기록
- [x] 우편 패널에 `상자 · N2/B1/A1` 표시 추가
- [x] render-check에 legacy chest-mail migration 시나리오 추가: `chestMailAction.pass=true`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 116, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`

## Phase 35-A Steam v1.00.12 Cube 미해금 클래스 장비 제한 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`의 `Equipment for DLC characters you have not purchased will no longer appear during Synthesis` 항목 확인
- [x] 기본 3직업만 해금된 상태에서도 seed 9 Cube 무기 제작이 `dagger`를 만들 수 있음을 RED 테스트로 재현
- [x] `pickItemTemplate`/`makeItem`에 선택적 item type 필터를 추가하고 기존 드랍/상자 경로는 전체 풀 유지
- [x] Cube 제작/봉헌 무기만 `roster.unlocked` 기반 허용 타입으로 제한: warrior sword/axe, archer bow, mage/priest staff, rogue dagger
- [x] render-check에 seed 9 locked roster 시나리오 추가: `lockedCubeAction.pass=true`, 제작 결과 `axe`, 패널 `단검` 미표시 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 117, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`

## Phase 36-A Steam v1.00.12 전사 첫 보상 검 지급 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`의 `Knight as your first character` 첫 보상 Sword 수정 항목 확인
- [x] 로컬 Knight 대응 직업을 `warrior`로 확정하고, 전사 리더 첫 일반 상자가 seed 1에서 `bow`를 지급하는 문제를 RED 테스트로 재현
- [x] 첫 보상 판정: `rewards.opened === 0`이고 현재 리더가 `warrior`면 상자 보상 장비를 `weapon`/`sword`로 강제
- [x] 기존 Act Boss Chest 액세서리 확률 경로와 일반 상자 장비/이력 기록 경로는 유지
- [x] render-check에 전사 리더 첫 상자 시나리오 추가: `warriorFirstReward.pass=true`, 보상 `Common 철제 검`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 118, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`, `screenshots/14-warrior-first-reward.png` 확인

## Phase 37-A Steam v1.00.12 비정상 장비 삭제/정리 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Server Migration Update (Ver 1.00.12)`와 Market reopening의 invalid/abnormal item 처리 항목을 다음 누락 후보로 확정
- [x] 저장 파일에 slot/type 불일치 장비와 알 수 없는 rarity 장비가 남아 장비/거래소/우편함으로 넘어가는 문제를 RED 테스트로 재현
- [x] `normalizeItem` 공용 유효성 검사를 추가: slot/type 조합, rarity, level/power, stats/affix 키를 정규화
- [x] save equipment, mailbox item, market/ship listing이 모두 `normalizeItem`을 거쳐 비정상 장비를 삭제하도록 연결
- [x] render-check에 invalid save 주입 시나리오 추가: `invalidItemCleanup.pass=true`, 정상 방어구는 유지되고 무효 무기/우편/거래소 상품은 제거
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 119, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`, `screenshots/15-invalid-item-cleanup.png` 확인

## Phase 38-A Steam v1.00.09 거래소 Unique Stats 표시 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스 `Hotfix Update [Ver 1.00.09]`의 `Unique Stats of some equipment were not shown in item descriptions on the Market` 항목을 다음 결손으로 확정
- [x] 거래소 구매 카드가 `itemStats`만 표시하고 `affixes` 줄을 누락하는 문제를 render-check RED로 재현
- [x] 거래소 구매 카드에 기존 장비 카드와 같은 `itemAffixes` 표시를 연결해 고유/어픽스 스탯을 함께 노출
- [x] render-check에 시장 affix 설명 시나리오 추가: `marketAffixDescription.pass=true`, 카드 텍스트 `치확 +5%`
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 119, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, render-check `VERDICT PASS`, `screenshots/16-market-affix.png` 확인

## Phase 39-A Steam Store Mouse Only Option — 완료 (2026-06-16)

- [x] Steam 공식 appdetails category `Mouse Only Option`을 다음 결손으로 확정
- [x] 브라우저 표면에서 키보드 없이 주요 패널을 열 수 있는 mouse dock이 없음을 render-check RED로 재현
- [x] `#panel-dock` 추가: 파티/인벤토리/스킬/룬/큐브/업적/거래소/펫/포탈/우편함 10개 패널을 마우스 버튼으로 전환
- [x] Tauri tray 메뉴도 모든 주요 패널을 열 수 있게 확장해 클릭통과 오버레이에서도 마우스 경로 보존
- [x] render-check에 mouse-only dock 시나리오 추가: `mouseOnlyDock.pass=true`, 거래소/우편함 마우스 전환 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 119, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/03-panel.png` 확인

## Phase 40-A Image2 배경 원본 고정 + 배경제거 루프 — 완료 (2026-06-16)

- [x] 도형/PIL fallback과 로컬 mflux 생성 경로를 중단하고 Image2 원본 PNG만 배경 소스로 사용하도록 루프 수정
- [x] `src/assets/bg/image2_raw`에 Image2 10개 원본을 보존하고 `bg:loop`가 원본 복구 → 정제 → 감사 순서로만 동작하게 변경
- [x] 크로마 잔여 검사를 green/magenta로 확장하고, 하단 floor/ground 잔여는 `bottom_contact`, `dense_bottom_rows`, `lower_strong_rows`, `ground max_alpha`로 차단
- [x] 상단 밀집도는 무리한 절단을 유도하지 않도록 정보 값으로만 기록하고, sky/key 잔여와 top edge 접촉은 별도 검사 유지
- [x] 검증: `pnpm bg:loop`, `pnpm audit:bg`, `pnpm tsc --noEmit`, render-check `VERDICT PASS`, `screenshots/background-alpha-contact-sheet.png`, `screenshots/03-panel.png` 확인

## Phase 41-A Steam Store Custom Volume Controls — 완료 (2026-06-16)

- [x] Steam Store 접근성 항목 `Custom Volume Controls` 대비 로컬 오디오/볼륨 구현이 비어 있음을 결손으로 확정
- [x] `AudioSettings` 저장 상태 추가: master/bgm/sfx/muted 정규화, save version 28 마이그레이션
- [x] WebAudio 기반 BGM/SFX 엔진 추가: 전투/보상 floating 이벤트가 실제 SFX 재생 경로를 호출
- [x] 설정 패널 + mouse dock/tray `설정` 경로 추가: 전체/배경/효과 슬라이더와 음소거/초기화 버튼
- [x] render-check에 `audioAction.pass=true` 추가: 슬라이더 35/12/88 저장, context running, played > 0 검증
- [x] 검증: `pnpm tsc --noEmit`, `pnpm test`, render-check `VERDICT PASS`, `screenshots/03b-settings.png` 확인

## Phase 42-A Image2 지면 + 캐릭터 박스 제거 + 수동 강타 — 완료 (2026-06-16)

- [x] 사용자 피드백 반영: Image2 원본에서 실제 지면 밴드를 찾아 76px ground 레이어에 배치하고 렌더 opacity 1로 표시
- [x] ground 감사 기준을 투명 placeholder 금지로 전환: green/magenta/top/edge chroma 0, alpha_pixels > 120 확인
- [x] 캐릭터/적 DOM root/sprite에 들어간 반투명 배경색 제거로 네모 박스 제거
- [x] 수동 `강타` 전투 버튼 추가: 실제 적 HP 감소, 쿨다운, 콤보, slash FX, SFX 경로 연결
- [x] render-check에 `floorLayer.pass`, `boxCleanup.pass`, `manualAction.pass` 추가
- [x] 검증: `pnpm bg:loop`, `pnpm tsc --noEmit`, 전체 vitest 126, `pnpm sim:determinism`, render-check `VERDICT PASS`, `screenshots/02-after-combat.png`, `screenshots/03c-combat.png` 확인

## Phase 43-A Steam Store Cloud/Stats 대응 — 완료 (2026-06-16)

- [x] Steam Store feature `Steam Cloud`, `Stats`를 다음 결손으로 확정하고 로컬 저장/통계 구현이 이름뿐임을 확인
- [x] `Cloud` 대응을 Steam API 위장 없이 로컬 백업 슬롯으로 구현: 현재 세이브 직렬화, 요약 저장, 복원, 삭제 지원
- [x] 설정 패널에 `로컬 백업` 버튼 3종 추가: 백업 후 진행, 복원 시 tick/골드가 백업 시점으로 회귀
- [x] `Stats` 대응 통계 패널 추가: 성장/전투/재화/장비/큐브/거래/보상/시스템 8개 누적 카드
- [x] mouse dock `K`, 키보드 `K`, Tauri tray `통계 열기`로 통계 패널 접근 경로 추가
- [x] render-check에 `cloudAction.pass`, `statsAction.pass` 추가하고 `screenshots/03d-cloud.png`, `screenshots/06b-stats.png` 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 129, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`

## Phase 44-A Steam Store 3 Stash Pack 대응 — 완료 (2026-06-16)

- [x] Steam Store DLC `Three Stash Pack` / `3 Stash Pack`을 다음 결손으로 확정하고, 비장착 보상 장비가 보존되지 않는 문제 확인
- [x] `StashState` 추가: 12칸 보관함, 누적 보관/판매/분해/폐기 카운터, save version 30 마이그레이션
- [x] 상자/우편 보상 장비가 자동 장착되지 않으면 보관함에 저장되도록 연결
- [x] 보관함 패널 추가: 장비 카드, 추천장착, 판매, 분해 버튼과 `B` dock/단축키/tray 접근 경로
- [x] 통계 패널 시스템 카드에 보관함 현황 반영
- [x] render-check에 `stashAction.pass=true` 추가: 상자 보상 저장 → 보관함 판매 → 골드/판매 카운터/아이템 수 변화 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 132, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/04b-stash.png` 확인

## Phase 45-A Image2 바닥/벽 불투명 보정 — 완료 (2026-06-16)

- [x] 사용자 피드백 반영: 하늘 투명은 유지하되 바닥면과 벽면 픽셀은 흐리게 남지 않도록 알파 처리 기준 변경
- [x] backdrop 구조물은 일정 alpha 이상이면 불투명화하고, 지면 ground 레이어는 visible 픽셀을 전부 alpha 255로 고정
- [x] ground 감사 기준 강화: `max_alpha=255`, `semi_pixels=0`, `opaque_pixels>=120`, green/magenta/edge chroma 0
- [x] 검증: `pnpm bg:loop`, `pnpm tsc --noEmit`, 전체 vitest 132, `pnpm build`, render-check `VERDICT PASS`, `screenshots/background-ground-contact-sheet.png`, `screenshots/02-after-combat.png` 확인

## Phase 46-A Steam Class Bundle Hunter/Slayer 대응 — 완료 (2026-06-16)

- [x] Steam Store DLC `Priest (Class)`, `Hunter (Class)`, `Slayer (Class)` 기준으로 로컬 클래스 표기/역할 결손 확인
- [x] 저장 호환을 위해 내부 `archer`/`rogue` ID는 유지하고, 플레이어 표기를 `헌터`/`슬레이어`로 정리
- [x] 클래스 메타에 `base/free/dlc` 출처와 Steam storeName을 추가하고 파티 패널에 `DLC`/`FREE` 배지 표시
- [x] Hunter 실제화: `사냥덫`이 주변 3개 적에게 피해와 쿨다운 지연을 적용
- [x] Slayer 실제화: `처형`이 적의 잃은 체력 비율에 따라 피해가 증가
- [x] render-check에 `classDlcAction.pass=true` 추가: 헌터/슬레이어/DLC/FREE/처형 패널 readback 확인
- [x] 토글형 패널 검수 보정: readback 통과 후 스크린샷에 패널이 닫히지 않도록 `ensurePanelOpen` 경로 적용
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 135, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/03-panel.png`, `screenshots/background-ground-contact-sheet.png` 확인

## Phase 47-A Steam invalid item popup 안내 보완 — 완료 (2026-06-16)

- [x] Steam 공식 뉴스의 invalid/abnormal item 처리 항목 대비 로컬은 삭제만 하고 플레이어 안내가 없음을 다음 결손으로 확정
- [x] save version 31: 무효 장비 정리 결과를 `integrity` 상태로 저장하고 장비/우편/거래/보관 표면별 카운트 기록
- [x] 우편함 상단 `정리 안내` 카드 추가: 무효 장비 정리 수와 표면별 수량 표시, `확인` 버튼으로 닫힘 상태 저장
- [x] 기존 `normalizeItem` 기준을 재사용해 삭제 기준과 안내 카운트 기준이 어긋나지 않도록 구성
- [x] render-check에 invalid save 안내 시나리오 강화: 삭제, 안내 노출, 확인 후 acknowledged까지 검증
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 135, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/15-invalid-item-cleanup.png` 확인

## Phase 48-A Steam EULA/Terms Re-consent 대응 — 완료 (2026-06-16)

- [x] Steam Store의 3rd-party EULA와 v1.00.12 Terms Re-consent/Data Collection Consent 항목 대비 로컬 동의 표면 부재를 다음 결손으로 확정
- [x] `tbh.consent.v2` 버전 저장 키 추가: 로컬 저장/통계/백업만 기기에 보관한다는 시작 동의 화면 구현
- [x] 동의 전 빈 HUD가 뜨지 않도록 `#hud:empty` 처리, 동의 후에만 게임 루프 시작
- [x] render-check에 `consentAction.pass=true` 추가: 최초 화면 노출, 버튼 클릭, 저장값 생성, 게임 시작까지 검증
- [x] 바닥/벽 불투명 재검수: `pnpm bg:loop`에서 10개 ground `max_alpha=255`, `semi_pixels=0`, backdrop chroma/contact 0 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 137, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/00-consent.png`, `screenshots/02-after-combat.png` 확인

## Phase 49-A 검수 루프 e2e 실행성 복구 — 완료 (2026-06-16)

- [x] Phase 48 잔여 결손 재현: `pnpm e2e`가 `@playwright/test` 미설치와 pnpm store v10/v11 불일치로 실행 불가
- [x] `CI=true pnpm install`로 store를 정규화하고 `@playwright/test 1.61.0`을 로컬 devDependency로 추가
- [x] `pnpm e2e`를 로컬 `playwright test e2e` 실행으로 고정하고 Chromium 브라우저 설치
- [x] DOM 렌더러 기준에 맞게 overlay e2e를 canvas alpha가 아닌 DOM sprite/background visibility 검수로 보정
- [x] 검증: `pnpm e2e` 2 passed, `pnpm tsc --noEmit`, 전체 vitest 137, `pnpm sim:determinism`, `pnpm bg:loop`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`

## Phase 50-A Image2 배경 3072px 무봉합 스크롤 — 완료 (2026-06-16)

- [x] 사용자 피드백 재현: 768px 단일 타일 반복 때문에 성/벽/바닥이 화면 안에서 다닥다닥 복제되고 끊겨 보임
- [x] Image2 원본 하단의 alpha 0 RGB 바닥 정보를 복구해 ground를 불투명 바닥/벽 레이어로 재생성
- [x] backdrop은 3072px sparse loop strip으로, ground는 3072px mirrored loop strip으로 분리해 실제 반복 경계를 화면 밖으로 밀어냄
- [x] 중앙 세로 이음선 블렌딩과 `seam_diff`, `bottom_coverage`, `semi_pixels=0` 감사 기준 추가
- [x] 인앱 브라우저 readback: `background-size` 3072px, floor opacity 1, 콘솔 에러 0
- [x] 검증: `pnpm bg:loop`, `node e2e/render-check.mjs`, `pnpm tsc --noEmit`, 전체 vitest 137, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, `cargo check`, `screenshots/02-after-combat.png` 확인

## Phase 51-A Image2 6144px 연속 배경 + Steam 16개 언어 기반 — 완료 (2026-06-16)

- [x] 사용자 피드백 재현: 3072px 원경을 브라우저에서 확대 표시하며 중앙에 하얀 세로 이음선이 남는 문제 확인
- [x] `generated/chroma` 원본만 정제 입력으로 사용하도록 고정해 이미 정제된 PNG를 다시 오염시키지 않도록 보정
- [x] backdrop은 6144x200 연속 strip, ground는 3072x76 불투명 strip으로 분리하고 원경만 0.45 parallax로 이동
- [x] alpha 보존형 seam 블렌딩과 좁은 needle-gap 보정으로 하늘 투명도는 유지하고 중앙 흰 줄만 제거
- [x] 배경 감사 강화: 6144px 내부 seam, `center_needle_diff`, empty-column run, ground opaque/semi/chroma 기준을 `pnpm bg:loop`에 통합
- [x] Steam Store 16개 언어 항목 대응 기반 구현: 동의/설정/HUD/패널 제목에 locale 저장, select 16개, en/ko 전환 검수 추가
- [x] 인앱 브라우저 readback: theme `ivory-citadel`, far `6144px 200px`, floor `3072px 76px`, floor opacity 1, 콘솔 에러 0
- [x] 검증: `pnpm bg:loop`, `pnpm tsc --noEmit`, 전체 vitest 141, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`, `screenshots/02-after-combat.png`, `screenshots/03b-settings.png` 확인

## Phase 52-A Image2 긴 통짜 배경 + 단일 레이어 적용 — 완료 (2026-06-16)

- [x] 사용자 피드백 반영: Image2 긴 원본 10개를 자르거나 억지로 늘리지 않고 2172x724 그대로 사용
- [x] 크로마키 배경제거 루프를 긴 원본 전용으로 정리하고, 별도 ground/floor 레이어 생성 제거
- [x] DOM 렌더러를 `.dom-world-far` 단일 배경 레이어로 단순화하고 `WORLD_WRAP=2172`로 스크롤 반복 기준 변경
- [x] 캐릭터/몬스터 기준선을 이미지 내부 바닥 높이에 맞춰 조정해 투명 영역 위에 서지 않도록 보정
- [x] 시장 어픽스 카드가 이름만 보이지 않도록 실제 스탯명도 함께 표시: `정밀 치확 +5%`
- [x] 검증: `pnpm bg:loop`, `pnpm tsc --noEmit`, 전체 vitest 146, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`, `screenshots/02-after-combat.png`, `screenshots/background-alpha-contact-sheet.png` 확인

## Phase 53-A Steam 16개 언어 심화: 핵심 패널 문구 — 완료 (2026-06-16)

- [x] Steam Store 16개 지원 언어 기준 대비, locale select만 있고 룬/큐브/마켓/우편/통계 패널에 한국어 고정 문구가 남는 결손 확인
- [x] `phrase()` 번역 경로 추가: 룬 노드명, Cube 작업명, 마켓/메일 상태, 통계 카드 제목과 세부 문구를 영어 locale에서 변환
- [x] 룬 카드 이름을 `node.name` 직접 출력에서 locale 변환 출력으로 변경
- [x] render-check `languageAction.deep` 확장: 영어 전환 후 룬/큐브/마켓/우편/통계 패널 대표 문구와 금지 한국어 잔류 검사
- [x] 검증: RED `phrase is not a function`, RED `공격 룬`, `pnpm tsc --noEmit`, 전체 vitest 147, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 54-A Steam 16개 언어 심화: 펫/보스/전투 로그 — 완료 (2026-06-16)

- [x] 다음 결손 확인: 펫 카드, 보스 라벨, 전투 플로팅, 보유 상자 이전 문구가 영어 locale에서 한국어로 남을 수 있음
- [x] `phrase()` 토큰 확장: 5개 펫명, 8개 보스 패턴명, 29개 act 보스 지역명, 보스 스킬/전투 로그, 보유 상자 이전 제목
- [x] 실제 렌더 경로 연결: 펫 카드 이름/완료 상태, DOM 보스 라벨, 캐시된 전투 플로팅 텍스트를 렌더 직전 locale 변환
- [x] render-check `languageAction.deep` 확장: Pets 패널, `.dom-boss-label`, `.dom-float`까지 읽어 `Bat Pet`, `Citadel`, `Duel Slash!` 확인
- [x] Image2 긴 원본 배경은 자르지 않고 2172x724 그대로 유지함을 render-check `backgroundLayer.size`로 재확인
- [x] 검증: RED `박쥐 펫`, FAIL `결투 베기!`, `pnpm tsc --noEmit`, 전체 vitest 148, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 55-A Steam 16개 언어 심화: 거래소 우편 제목 — 완료 (2026-06-16)

- [x] TASKS/Steam 기준 재스캔: 16개 언어 지원 대비 영어 우편함의 `거래소 구매품`이 `Market Purchase품`으로 남는 실제 결손 확인
- [x] RED 테스트 추가: `goalText("거래소 구매품", "en")`이 `Market Purchase품`으로 실패함을 확인
- [x] `거래소 구매품 -> Market Purchase Item` 전체 토큰 추가로 부분 치환 충돌 제거
- [x] render-check 보강: 영어 locale 별도 페이지에서 시장 갱신/구매 후 우편함을 열어 `Market Purchase Item` 및 한국어 잔여 0개 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 149, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, 실제 Playwright 우편함 readback `koCount: 0`, render-check `VERDICT PASS`

## Phase 56-A Steam 16개 언어 심화: 영어 deep coverage 회귀망 — 완료 (2026-06-16)

- [x] 다음 후보 검수: chest mail, reward history, goal chips, integrity notice가 영어 별도 페이지에서 한국어 없이 렌더되는지 직접 확인
- [x] `englishDeepCoverage` 추가: 목표 칩 `Next Boss/Boss Progress/Next Gear`, 상자 우편 `Held Chests Migrated`, 보상 이력 `Chest Mail Claimed`, 정리 안내 `Cleanup Notice` readback
- [x] 각 영어 deep 화면의 `koCount === 0`을 render-check pass 조건에 연결해 형식만 있는 회귀 검수를 차단
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 149, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `englishDeepCoverage.pass=true`, `VERDICT PASS`

## Phase 57-A Steam 16개 언어 심화: 영어 외 core gameplay fallback 제거 — 완료 (2026-06-16)

- [x] 다음 후보 검수: UI 라벨은 16개 언어지만 목표/우편/보상/정리 안내 core gameplay 문구가 영어 fallback으로 남는 실제 결손 확인
- [x] RED 테스트 추가: 영어 외 14개 locale에서 `Boss Progress`, `Held Chests Migrated`, `Chests 4`, `Invalid gear`류 fallback 실패 확인
- [x] locale별 core gameplay override 추가: 목표 칩, 보유 상자 이전, 상자 우편 수령, 우편 요약/버튼, 무결성 안내 핵심 토큰
- [x] render-check `localeGameplayCoverage` 추가: 14개 locale 별도 렌더에서 목표/우편/보상/정리 안내 readback 및 영어 fallback 금지 검사
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 150, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `localeGameplayCoverage.count=14`, `VERDICT PASS`

## Phase 58-A Steam 16개 언어 심화: 세부 gameplay fallback 제거 — 완료 (2026-06-16)

- [x] 다음 후보 검수: 아이템/스킬/룬/마켓 세부 문구가 영어 외 14개 locale에서 영어 fallback으로 남는 결손 확인
- [x] RED 테스트 추가: 프랑스어 `Mage`, `Slam`, `HP Rune`, `No affixes`, `Sell`류 fallback 실패 확인
- [x] 14개 locale 세부 gameplay override 추가: 클래스/역할/스킬/룬/슬롯/스탯/거래 액션/무어픽스 문구 보완
- [x] render-check `localeDetailCoverage` 추가: 14개 locale 스킬/룬/마켓 readback 및 영어 fallback 목록 0개 확인
- [x] 배경 유지 검수: Image2 긴 원본 `2172px 724px`, 별도 floor layer 없음, `backgroundLayer.pass=true`
- [x] 검증: `pnpm tsc --noEmit`, `pnpm test tests/localize.test.ts` 152, render-check `localeDetailCoverage.count=14`, `VERDICT PASS`

## 다음 루프 후보 — Steam 원본 대비 부족분

- [x] Phase 59-A 게임 플레이/컨텐츠 루프: 일반 몬스터가 수치 배율만 달라 컨텐츠 체감이 약한 결손 보완
- [x] Phase 60-A 형식만 있는 기능 감사: 스킬 교본이 슬롯만 늘리고 스킬 운용 선택은 고정 순서였던 결손 보완
- [x] Phase 61-A 형식만 있는 스탯 감사: `cooldownReduction`/`moveSpeed`가 이름·점수만 있고 전투에 연결되지 않은 결손 보완
- [x] Phase 62-A 형식만 있는 패시브 감사: 클래스 패시브 스킬이 패널 이름만 있고 실제 전투 스탯에 연결되지 않은 결손 보완
- [x] Phase 63-A 형식만 있는 액티브 버프 감사: Priest Bless가 지속시간 표시만 있고 실제 power 버프에 연결되지 않은 결손 보완
- [x] Phase 64-A 게임 플레이/빌드성 감사: 파티 조합이 편성 순서만 바꾸고 실제 빌드 보너스가 약한 결손 보완
- [x] Phase 65-A 형식만 있는 세트 효과 감사: 세트 보너스가 전투 수치만 있고 UI 확인 경로가 약한 결손 보완
- [x] Phase 66-A 적/드랍/용병 체감 보강: 몬스터가 정적 타일 위주고 드랍/용병 선택 체감이 약한 결손 보완
- [ ] 다음 형식 감사: 적 공격/사망 모션, 보스별 전용 외형, 용병별 장비 추천/잠금 해제 목표 재스캔

## Phase 59-A 엘리트 몬스터 전투/보상/라벨 — 완료 (2026-06-16)

- [x] 부족분 확정: 54종 몬스터는 존재하지만 일반 몬스터의 전투 사건/보상 차이가 약해 후반 반복 체감이 부족함
- [x] 엘리트 속성 4종 추가: 광분, 석갑, 맹독 정예, 보물
- [x] 스폰 연결: 고레벨 일반 몬스터가 결정적 RNG로 엘리트 속성을 얻고 HP/공격/방어/보상 메타데이터를 보유
- [x] 전투 연결: 맹독 정예 공격은 영웅 파티에 독 DoT를 남기고, 광분/석갑은 이동/쿨다운/방어 수치에 실제 반영
- [x] 보상 연결: 엘리트 처치가 골드/경험치, 상자 진행도, 드롭/희귀도 보너스에 반영
- [x] 렌더 연결: `.dom-enemy[data-elite]` 라벨과 엘리트 HP 색상 표시, render-check `eliteAction.pass=true`
- [x] RED/GREEN: 스폰 메타데이터, 맹독 DoT, 보물 엘리트 보상 증가 테스트 추가
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 155, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 60-A 스킬 우선순위 전술 — 완료 (2026-06-16)

- [x] 부족분 확정: 스킬 교본은 `skillSlots`만 늘리고 각 클래스 액티브 스킬 운용 순서는 고정이라 조합/빌드성이 약함
- [x] RED 테스트 추가: 마법사 1슬롯에서 `mage_freeze`를 우선 지정해도 기존 전투가 `mage_fire_blast`를 먼저 시전하는 실패 확인
- [x] 전투 연결: `skillTactics.priority`를 추가하고 `ensureSkillStates`가 우선순위 기반 액티브 순서를 사용
- [x] 저장 연결: save version 32, `normalizeSkillTactics`, serialize/deserialize 보존 테스트 추가
- [x] 렌더 연결: 스킬 패널에 전체 액티브 스킬 `우선` 버튼 추가, 파티 요약과 전투 슬롯은 같은 정렬 기준 사용
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 157, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `skillTacticAction.pass=true`, `VERDICT PASS`

## Phase 61-A 장비 재감/이속 실전 연결 — 완료 (2026-06-16)

- [x] 부족분 확정: `cooldownReduction`, `moveSpeed`는 장비/세트/큐브/표기에는 있지만 실제 스킬 쿨다운과 이동에는 미반영
- [x] RED 테스트 추가: 재감 장비가 `mage_fire_blast` 쿨다운을 줄이지 못하고, 이속 장비가 영웅 이동거리를 늘리지 못하는 실패 확인
- [x] 전투 연결: 액티브 스킬 시전 시 장비 재감 최대 75% 적용, 영웅 이동 속도에 장비 `moveSpeed` 최대 150% 적용
- [x] GREEN: `tests/skills.test.ts`, `tests/tick.test.ts`, `pnpm tsc --noEmit` 통과
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 159, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 62-A 클래스 패시브 실전 연결 — 완료 (2026-06-16)

- [x] 부족분 확정: 클래스 패시브 스킬은 스킬 패널에 표시되지만 `equipmentStats`/파생 전투 스탯에는 미반영
- [x] RED 테스트 추가: 마법사 지혜, 전사 강철피부, 헌터 사냥본능, 슬레이어 살육본능, 사제 신앙이 파생 스탯에 없음을 확인
- [x] 전투 연결: `equipmentStats`가 장비/세트 보너스와 함께 클래스 패시브 스탯을 병합하도록 보완
- [x] GREEN: `tests/items.test.ts`, `tests/skills.test.ts`, `tests/tick.test.ts`, `pnpm tsc --noEmit` 통과
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 161, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 63-A 액티브 버프 실전 연결 — 완료 (2026-06-16)

- [x] 부족분 확정: `priest_bless`는 `stat: power +8` 데이터와 지속시간이 있지만 실제 파생 스탯에는 미반영
- [x] RED 테스트 추가: Bless 시전 후 아군에게 `buffSkillId`가 없고 `equipmentStats` power가 증가하지 않는 실패 확인
- [x] 전투 연결: 버프 시전 시 `buffSkillId` 저장, 만료 시 제거, 활성 버프 스킬의 `stat/statValue`를 파생 스탯에 병합
- [x] GREEN: `tests/skills.test.ts`, `tests/items.test.ts`, `pnpm tsc --noEmit` 통과
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 162, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 64-A 파티 조합 시너지 — 완료 (2026-06-16)

- [x] 부족분 확정: 원작의 classes/items/skills/builds 전략성 대비, 편성 조합이 전투 빌드 보너스로 읽히는 장치가 약함
- [x] `activePartySynergies`, `partySynergyStats` 추가: 마법사+헌터, 전사+사제, 헌터+슬레이어, 5직업 조합 보너스 정의
- [x] 전투 연결: `normalizeParty/withPrimary`가 파티 조합 보너스를 실제 영웅 maxHp/power/defense에 병합
- [x] 렌더 연결: 파티 패널에 `조합 효과`와 활성 시너지 칩 표시, render-check `partySynergyAction.pass=true`
- [x] 회귀 보완: 수동 강타 render-check를 활성 버튼 대기 + 런타임 직접 호출로 안정화
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 163, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 65-A 세트 효과 가시화 — 완료 (2026-06-16)

- [x] 부족분 확정: 세트 장비 보너스는 `equipmentStats`에 반영되지만 파티 패널에서 현재 활성 세트를 확인하기 어려움
- [x] 전투/데이터 연결: `activeSetBonuses`를 분리해 2피스/3피스 활성 세트와 스탯 목록을 직접 조회
- [x] 렌더 연결: 영웅 카드에 `세트 효과` 칩과 세트명/피스/스탯 표시 추가
- [x] render-check `setBonusAction.pass=true`: 폭풍 3/3, 공속 +10%, 치확 +8% readback 및 `screenshots/03e-set-bonus.png` 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest, `pnpm sim:determinism`, `pnpm e2e`, `pnpm build`, render-check `VERDICT PASS`

## Phase 66-A 적 모션/드랍/용병 선택 보강 — 완료 (2026-06-16)

- [x] 부족분 확정: 54종 몬스터 데이터는 존재하지만 실제 렌더는 정적 타일 위주라 적 다양성과 게임 체감이 약함
- [x] CC0 에셋 추가: OGA 고블린, 유령, 박쥐, 스켈레톤, 슬라임, 거미 시트를 `src/assets/enemies/animated/`에 기록된 출처와 함께 추가
- [x] 렌더 연결: 몬스터 family별 `enemyFrameFor` 매핑, `.dom-enemy[data-motion-sheet]` readback, 크로마키 박쥐 PNG 알파 정제
- [x] 드랍 연결: 스켈레톤/고블린/데몬/오크/거미/박쥐/망령/슬라임 계열별 장비 슬롯과 타입 성향 추가
- [x] 용병 UI 연결: 파티 패널을 `용병 선택` 카드형 UI로 변경하고 고용/슬롯 지정/역할/배지 표시 유지
- [x] render-check `enemyMotionAction.pass=true`: 6종 적, 5개 이상 시트, 프레임 진행 readback 및 `screenshots/18-enemy-motion.png` 확인
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 168, `pnpm sim:determinism`, `pnpm e2e`, `pnpm audit:bg`, `pnpm build`, `cargo check`, render-check `VERDICT PASS`

## Phase 67-A 몬스터 미표시 회귀 수정 — 완료 (2026-06-16)

- [x] 재현: 인앱 브라우저에서 적 DOM은 있으나 큰 viewport에서 `#stage y=600`, 적 `y≈1150`로 밀려 첫 화면에서 안 보이는 상태 확인
- [x] 원인 분리: 액트 보스 상자 대기 분기가 다음 보스뿐 아니라 일반 적 생성까지 막아 빈 전투 화면을 만들 수 있음을 확인
- [x] 시뮬레이션 수정: `hasPendingActBossChest` 상태에서도 일반 몬스터 4마리는 유지하고, 다음 보스만 상자 개봉 후로 게이트
- [x] 레이아웃 수정: 브라우저/오버레이 루트 높이를 724px 기준으로 고정하고 stage/HUD/패널을 같은 기준면 안에 배치
- [x] render-check 보강: 액트 상자 대기 중 `enemies=4`, `domEnemies=4`를 필수 조건으로 검사
- [x] 검증: `pnpm test`, `pnpm tsc --noEmit`, `node e2e/render-check.mjs`, `pnpm build`, `pnpm sim:determinism`, `pnpm e2e`, 인앱 readback `#stage y=0`, 몬스터 4마리

## Phase 68-A 적 상태/보스 외형 가시화 — 완료 (2026-06-16)

- [x] 부족분 확정: 적 공격/피격/사망 모션과 보스 패턴은 데이터·이름은 있지만 실제 화면 차이가 약해 전투 피드백이 부족함
- [x] 렌더 연결: `enemyVisuals`로 공격 돌진, 피격 플래시/기울기, 사망 collapse/감쇠, 보스 패턴별 크기·필터·오라를 실제 DOM에 적용
- [x] 검수 안정화: 상태 검수 세이브에서 적이 다음 틱에 `walk`로 덮이지 않도록 사거리/쿨다운을 고정하고 `enemyStateVisualAction.pass=true` 추가
- [x] 스크린샷 확인: `screenshots/19-enemy-state-visuals.png`에서 공격 고블린, 피격 스켈레톤, 사망 유령, 대형 보스가 분리되어 보임
- [x] 인앱 브라우저 확인: `http://127.0.0.1:1420/` readback `#stage y=0`, `enemyCount=4`, `visibleEnemies=4`, sprite PNG 로드 확인
- [x] 검증: `pnpm test`, `pnpm tsc --noEmit`, `node e2e/render-check.mjs`, `pnpm build`, `pnpm sim:determinism`, `pnpm e2e`, `pnpm audit:bg`

## Phase 69-A 용병별 빌드 추천/장비 적합도 — 완료 (2026-06-16)

- [x] 부족분 확정: 원작의 class/item/skill 조합 빌드성 대비, 용병 UI는 고용/슬롯/장비명 위주라 무엇을 맞춰야 하는지 약함
- [x] 데이터 연결: `classBuilds`로 직업별 추천 무기/방어구/장신구 타입과 우선 스탯을 정의
- [x] 판정 연결: `gearFit`이 현재 장비 타입/스탯을 계산해 전사/헌터/마법사/사제/슬레이어별 적합도를 표시
- [x] 렌더 연결: 용병 카드에 `추천`, `적합 NN%`, 잠금 카드 `해금 목표`, 영웅 카드 `장비 추천`을 표시
- [x] 검증: `pnpm test` 175, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `partyBuildAction.pass=true`, 인앱 파티 패널 readback

## Phase 70-A 몬스터 가독성 회귀 수정 — 완료 (2026-06-16)

- [x] 재현: 인앱 브라우저에서 `enemyCount=4`, `visibleEnemies=4`인데 실제 화면에서는 어두운 몬스터가 캐릭터/이펙트/밝은 배경에 묻혀 안 보이는 상태 확인
- [x] 원인 분리: 생성/DOM/좌표 문제는 아니고, 고레벨 저장 상태에서 작은 모션 시트와 겹침 때문에 시각적 가독성이 낮았음
- [x] 렌더 수정: 몬스터 스케일을 높이고, 기본 윤곽/그림자 필터와 화면용 적 분산 배치를 추가
- [x] 검수 보강: render-check가 예전 `tile_00xx` 배경만 적으로 세던 문제를 `.dom-enemy` 루트 rect 기준으로 수정하고 tiny enemy를 실패 처리
- [x] 검증: `pnpm test` 175, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm build`, `pnpm sim:determinism`, `pnpm e2e`, `pnpm audit:bg`, 인앱 readback `visibleEnemies=4`

## Phase 71-A 몬스터 단계 난이도 — 완료 (2026-06-16)

- [x] 부족분 확정: 고레벨 몬스터가 너무 쉽게 잡혀 장비 파밍과 전략 압박이 약함
- [x] 전투 연결: `enemyPowerStage`를 추가해 몬스터 HP/공격/방어가 단계적으로 상승하고 보스도 같은 단계 곡선을 타도록 보정
- [x] 렌더 연결: HUD에 `위협 S단계`를 표시해 현재 적 파워 단계를 바로 읽을 수 있게 함
- [x] 검수 보강: progression/spawn 테스트로 일반 적과 보스의 단계 상승 수치를 고정
- [x] 검증: `pnpm test` 181, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm sim:determinism`, `pnpm build`

## Phase 72-A 신규 직업 5종과 선택 UI — 완료 (2026-06-16)

- [x] 부족분 확정: 근접/원거리/마법/힐러 외 역할군이 부족해 파티 조합 다양성이 약함
- [x] 데이터 연결: 기사, 레인저, 소서러, 성기사, 드루이드를 추가하고 스탯/역할/출처/스킬 20개/패시브를 정의
- [x] 전투 연결: 레인저 다중 사격, 소서러 연쇄 타격, 기사/성기사 보호 버프, 드루이드 회복/속박, 새 파티 시너지와 장비 추천을 실제 수치에 연결
- [x] 렌더 연결: 신규 직업 atlas 프레임, 한/영 표기, Cube 제작 타입, 용병 카드 추천/적합도, 패널 스크롤 UI 보완
- [x] 진입 보정: 고레벨 세이브에서 새 직업을 편성하면 현재 파티 평균 기반 훈련 장비와 풀HP로 시작하도록 보완
- [x] 인앱 확인: `http://127.0.0.1:1420/`에서 성기사 고용 후 S1 배치, 전투 카드/스킬/장비 추천 표시 확인
- [x] 검증: `pnpm test` 182, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `VERDICT PASS`, `rosterAction.recruit.pass=true`, `pnpm sim:determinism`, `pnpm build`

## Phase 73-A 신규 직업 locale + 5인 roster 저장 보존 — 완료 (2026-06-16)

- [x] 부족분 확정: Phase 72 신규 5직업은 한/영만 있고 14개 locale 세부 검수와 render-check coverage가 빠져 있음
- [x] 다국어 연결: 기사/레인저/소서러/성기사/드루이드 역할/20개 스킬을 Steam 16개 언어 기준의 14개 추가 locale에 연결
- [x] 검수 보강: localize 테스트와 render-check `localeDetailCoverage`가 파티/스킬 패널에서 신규 직업 fallback을 잡도록 확장
- [x] 저장 버그 수정: save/load가 rune partySize 없이 roster를 정규화해 5인 편성을 3인으로 자르던 문제 수정
- [x] 인앱 확인: `http://127.0.0.1:1420/` 파티 패널에 신규 5직업 표시, 스킬 패널에 성기사 공격/힐/방벽/패시브 readback
- [x] 검증: `pnpm test` 184, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`

## Phase 74-A 신규 직업 전용 FX + 무기 부유 회귀 수정 — 완료 (2026-06-17)

- [x] 부족분 확정: 신규 직업은 전투 수치/스킬은 있으나 스킬 FX가 `spark` fallback 중심이고 일부 class atlas 프레임은 몸통 없이 무기만 떠 보임
- [x] FX 연결: 기사/레인저/소서러/성기사/드루이드 액티브 15개 스킬에 시전/타격 2단계 전용 FX를 연결
- [x] 자산 연결: `star_cross`, `star_glow`, `flame_tiny` PNG를 EffectSprite/asset/effectMeta에 연결하고 DOM `data-sprite` 검수 계약 추가
- [x] 렌더 수정: 신규 직업 atlas 프레임을 full-body Puny 시트로 교체해 인앱 브라우저의 무기만 떠다니는 회귀 제거
- [x] render-check 보강: `newClassFxAction.pass=true`, `effectCount=15`, 신규 직업 FX DOM sprite 7종 이상 확인
- [x] 인앱 확인: `http://127.0.0.1:1420/` readback `hasAtlasPlayer=false`, 플레이어 레이어 `puny/priest`, `puny/warrior`, `puny/archer`, 48x48 full-body rect
- [x] 검증: `pnpm test` 185, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e`

## Phase 75-A 보스별 드랍 목표 + 파밍 전략 표면 — 완료 (2026-06-17)

- [x] 부족분 확정: 보스는 120개 이름/패턴/스탯은 있으나 보스별 파밍 목표가 없어 원작 class/item/skill 빌드 파밍 맛이 약함
- [x] 데이터 연결: 8개 보스 패턴에 `파쇄 무기`, `결투 무기`, `철벽 방어구`, `수호 장신구` 등 slot/type 목표 드랍을 추가
- [x] 보상 연결: boss/act boss chest가 현재 보스 목표 slot/type을 따라 장비를 생성하고 기존 act boss accessory stage 호환도 유지
- [x] 렌더 연결: `다음 보스` 목표 피드에 `드랍 ...`을 표시하고 보스 DOM에 `data-boss-loot` readback을 추가
- [x] 다국어 연결: `Drop Crusher Weapons` 등 보스 드랍 목표가 영어/locale 경로에서 한국어 잔여 없이 표시되도록 토큰 추가
- [x] 인앱 확인: `http://127.0.0.1:1420/` 목표 피드 readback `T4 A3-10 BOSS · 드랍 수호 장신구`, `hasDropGoal=true`
- [x] 검증: `pnpm test` 186, `pnpm tsc --noEmit`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e`

## Phase 76-A 캐릭터 dead 프레임 + 생존자 카메라 회귀 수정 — 완료 (2026-06-17)

- [x] 재현: 인앱 브라우저에서 리더가 Puny `dead` 프레임에 고정되어 누워 있거나 무기 픽셀만 떠 보이고, 생존 동료는 카메라 밖에 있음
- [x] 원인 확정: 살아 있는 영웅도 사거리 안에서는 이전 `dead` 모션이 유지될 수 있고, 카메라가 항상 `state.player`만 따라가 생존 동료 전투를 놓침
- [x] 전투 보정: HP가 남은 영웅의 `dead` 모션을 다음 틱에서 idle로 정리
- [x] 렌더 보정: dead 영웅은 몸 없는 death 칸 대신 전신 idle 프레임을 fallback으로 쓰고, 카메라는 첫 생존 영웅을 따라가도록 변경
- [x] 에셋 출처 보강: Puny Characters 5종이 OpenGameArt Shade CC0 에셋임을 `CREDITS.md`에 기록
- [x] 검증: `pnpm test` 189, `pnpm tsc --noEmit`, 인앱 readback 생존 영웅 2명 중앙 표시, dead 리더는 카메라 밖으로 이동

## Phase 77-A 영웅 방향/공격/스킬/피격/사망 모션 보강 — 완료 (2026-06-17)

- [x] 부족분 확정: 스킬 시전이 기본 공격 모션에 바로 덮이고, 공격/피격 one-shot 모션이 마지막 프레임에 오래 멈춰 굳어 보일 수 있음
- [x] 전투 보정: 액티브 스킬 시전은 `skill` 모션과 짧은 쿨다운 잠금을 부여해 기본 공격 루프에 즉시 덮이지 않도록 수정
- [x] 렌더 보정: 실제 `motion`과 화면용 `displayMotion`을 분리하고 attack/skill/hit은 짧게 재생 후 idle 표시로 복귀
- [x] 시각 보정: skill은 발광 필터, hit은 피격 밝기 필터, dead는 전신 idle fallback과 낮은 opacity를 유지
- [x] 검수 보강: render-check `heroMotionAction`이 walk/attack/skill/hit/dead, 좌우 반전, 피격 필터, 사망 투명도, idle 복귀를 검사
- [x] 검증: `pnpm test` 191, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 브라우저 DOM readback 오류 없음

## Phase 78-A 실제 Pause animation 동작 — 완료 (2026-06-17)

- [x] 부족분 확정: Steam 원작의 `Input Pause animation` 대비, 기존 구현은 패널에 `PAUSE` 글자만 바뀌고 게임 루프는 계속 진행됨
- [x] 런타임 연결: `runtime.paused`를 추가하고 pause 중 tick/world scroll/effect/audio aging이 멈추도록 `advanceRuntime`을 차단
- [x] 입력 연결: 전투 도크 pause/play 버튼, Space 키, Tauri `toggle_pause` 이벤트를 같은 `window.togglePause` 경로로 통합
- [x] 검수 보강: render-check `pauseAction`이 pause 중 `tick/worldX` 고정과 resume 후 증가를 검사
- [x] 검증: `pnpm test` 192, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `pauseAction.pass=true`, `VERDICT PASS`

## Phase 79-A 스킬 전용 프레임 + 데스 settle 모션 — 완료 (2026-06-17)

- [x] 부족분 확정: `skill` 모션이 데이터상 이름은 있지만 실제 프레임은 `attack`을 재사용해 공격/스킬 차이가 약함
- [x] 에셋 연결: 10개 직업 모두 Puny 측면 행의 skill/throw 20-21열을 `skill` 모션 프레임으로 추가
- [x] 렌더 보정: `pickHeroMotionFrame`의 skill->attack 치환을 제거하고 `data-facing` readback을 추가
- [x] 데스 보정: death는 초반 collapse 프레임을 짧게 보여준 뒤 전신 idle fallback으로 settle해 누워서 정지한 잔상이 남지 않게 함
- [x] 검증: `pnpm test` 193, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `heroMotionAction.pass=true`, 인앱 브라우저 `http://127.0.0.1:1420/` 재로드 확인

## Phase 80-A 캐릭터 모션 체감 보강 — 완료 (2026-06-17)

- [x] 재현/가설: 누운 캐릭터처럼 보이는 원인은 Puny death 셀 잔상, 액션 루트 이동 부재, 좌우 반전 검수 부족 가능성으로 분리
- [x] 데스 보정: 영웅 death 초반은 prone death 셀 대신 전신 hit 프레임을 쓰고, 이후 전신 idle fallback + collapse root transform으로 settle
- [x] 액션 보정: attack/skill/hit/dead에 `strike/cast/recoil/collapse` 루트 모션 효과, opacity, transition을 추가
- [x] 검수 보강: `heroMotionAction`이 실제 `scaleX` 방향, root transform, motion effect, attack/skill 프레임 차이, hit/dead 표시를 함께 검사
- [x] 검증: `pnpm test` 193, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, `heroMotionAction.pass=true`, 인앱 브라우저 재로드 오류 0

## Phase 81-A OST 선택 + BGM 트랙 전환 — 완료 (2026-06-17)

- [x] 부족분 확정: Steam 원작은 Soundtrack DLC와 Supporter bundle 표면이 있으나, 현재 설정은 볼륨 3개와 단일 합성 BGM만 있음
- [x] 오디오 연결: `soundtrack` 설정과 작업표시줄/수정동굴/보스 3개 OST 트랙을 추가하고, 선택 변경 시 BGM oscillator를 교체
- [x] 렌더 연결: 설정 패널에 OST select와 재생 요약을 추가하고 저장/로드에서 legacy audio는 기본 OST로 보정
- [x] 검수 보강: render-check `audioAction`이 `soundtrack=boss`, `bgmTrack=boss`, `bgmTones=[130,196]`, 패널 `OST 보스 펄스`를 확인
- [x] 검증: `pnpm test` 194, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 브라우저 `http://127.0.0.1:1420/` 최신 화면 오류 0

## Phase 82-A Supporter Pack 펫 패시브 보상 — 완료 (2026-06-17)

- [x] 부족분 확정: Steam Supporter Pack은 3펫 보유만으로 보상이 적용되지만, 현재 펫 패널/보상식에 전용 펫 패시브가 없음
- [x] 데이터 연결: 검/나비/드래곤 Supporter 펫과 총합 `EXP +35%`, `골드 +25%`, `일반 상자 +20%` 보너스 추가
- [x] 전투/보상 연결: 처치 EXP/골드, 일반 상자 진행도, 상자/오프라인 EXP에 보유 패시브를 반영
- [x] 렌더/다국어 연결: 펫 패널에 Supporter Pack 3카드와 영어 `Sword Pet · Supporter Pack` 토큰 치환을 추가
- [x] 검증: `pnpm test` 199, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `petAction.pass=true`, `VERDICT PASS`

## Phase 83-A 반복 액션 모션 시작점 + 시각 체감 보강 — 완료 (2026-06-17)

- [x] 재현: 같은 `attack` 상태가 쿨다운 동안 유지되어 다음 공격 때 DOM `motionStartTick`이 재시작되지 않고, 48px 영웅이 화면에서 정지처럼 보일 수 있음
- [x] 전투 보정: `motionTick`과 `sim/motion.ts`를 추가해 공격/스킬/피격/사망/DoT/수동강타가 시작 tick을 새로 기록하도록 연결
- [x] 보스 보정: 보스 패턴 추가 피해도 현재 전투 tick을 직접 전달해 피격/사망 모션 시작점이 어긋나지 않도록 정리
- [x] 렌더 보정: 영웅 표시를 64px로 키우고 `data-motion-age/cell`, walk/idle bob, attack/skill/hit/dead 루트 모션을 추가
- [x] 검수 보강: 반복 기본 공격이 idle settle 후 같은 attack을 다시 시작하는 RED/GREEN 테스트 추가
- [x] 검증: `pnpm test` 199, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `heroMotionAction.pass=true`, `web_game_client` 캡처 확인, 인앱 readback 64x64 확인

## Phase 84-A 진행 지역 + Image2 배경 표면 강화 — 완료 (2026-06-17)

- [x] 부족분 확정: Steam 원작은 다양한 지역 탐험을 강조하지만, 현재 10개 Image2 배경은 진행 목표/HUD에서 지역으로 읽히지 않음
- [x] 데이터 연결: `src/data/regions.ts`에 10개 지역명과 진행도 매핑을 분리하고 배경 테마 선택과 공유
- [x] 렌더 연결: HUD와 `다음 보스` 목표 카드에 현재 지역명을 표시하고 `#stage`/`render_game_to_text`에 지역 readback 추가
- [x] 검수 보강: render-check가 DOM 지역명, 텍스트 상태, 목표 피드 지역명을 같은 시점에서 대조하고 카드/패널 실제 겹침만 판정
- [x] 검증: `pnpm test` 200, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, `web_game_client` 스크린샷 확인

## Phase 85-A 캐릭터 시선/공격/스킬/피격/데스 모션 보정 — 완료 (2026-06-17)

- [x] 재현/원인: Puny 영웅 시트가 서쪽 계열 행을 읽어 오른쪽 진행 화면에서 눕거나 옆으로 엇나간 듯 보임
- [x] 방향 보정: 10개 직업 idle/walk/attack/skill/hit/dead를 East/source screen-right 행 `y=192`로 통일
- [x] 데스 보정: 사망 초반은 전신 hit 프레임, 이후 전용 death 셀을 사용하고 root transform이 프레임을 찌그러뜨리지 않게 수정
- [x] 검수 보강: render-check가 방향 행, hit 셀, death 셀, 좌우 반전, attack/skill/hit/dead 상태를 함께 검사
- [x] 검증: `pnpm test` 201, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 브라우저 `cell=128,192` readback 확인

## Phase 86-A 신규 직업 전용 런타임 시트 연결 — 완료 (2026-06-17)

- [x] 부족분 확정: 기사/레인저/소서러/성기사/드루이드가 스킬/빌드는 있지만 기존 Puny 시트 설명에 전용 시트 대기 문구가 남아 있음
- [x] 자산 보강: CC0 Puny 모션 템플릿을 유지한 전용 PNG 5종 `characters/generated/*.png` 생성
- [x] 런타임 연결: `puny-knight/ranger/sorcerer/paladin/druid` 시트 키로 매핑하고 로더가 새 PNG를 실제 backgroundImage로 사용
- [x] 검수 보강: domRenderer 테스트가 신규 직업 시트 공유 금지를 검사하고 render-check가 새 직업 FX 장면에서 전용 시트 5종 로드를 확인
- [x] 검증: `pnpm test` 202, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 브라우저 `generated/paladin.png` readback 확인

## Phase 87-A 영웅 모션 실플레이 가독성 보정 — 완료 (2026-06-17)

- [x] 재현: 최신 화면에서 death 셀이 회색으로 누운 오브젝트처럼 읽히고, 공격/스킬/피격 유지 시간이 짧아 정지처럼 보일 수 있음
- [x] 렌더 보정: 영웅 표시를 96px로 키우고 attack/skill/hit 유지 시간을 늘린 뒤 상태별 cue와 `data-motion-phase` readback을 추가
- [x] 데스 보정: prone death 셀 사용을 중단하고 전신 hit 셀 기반 fall/settle/fade로 처리해 누워서 가만히 보이는 잔상 제거
- [x] 검수 보강: render-check가 90px 이상 크기, 우향/좌향, attack/skill/hit/dead 셀, phase, fade settle을 함께 검사
- [x] 검증: `pnpm test` 202, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 readback 영웅 96x96/콘솔 오류 0

## Phase 88-A 보스 드랍 목표 실표면 강화 — 완료 (2026-06-17)

- [x] 부족분 확정: Steam 원작은 파밍/보스/드랍 목표를 강조하지만, 현재 보스 라벨은 이름만 보이고 목표 드랍은 데이터와 목표 피드에만 머무름
- [x] 렌더 보정: 보스 라벨을 제목/드랍 2줄 DOM으로 구성해 실제 전투 화면에서 `드랍 파쇄 무기`처럼 바로 읽히게 함
- [x] 검수 보강: render-check `bossAction`이 `data-boss-loot`뿐 아니라 실제 보스 라벨 텍스트에 드랍명이 포함되는지 검사
- [x] 검증: `pnpm test` 203, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 goal/readback 오류 0

## Phase 89-A 보스 패턴별 모션 프로필 구현 — 완료 (2026-06-17)

- [x] 부족분 확정: 보스는 패턴/드랍/오라가 있지만 프레임 선택은 일반 몬스터 family를 그대로 써 attack/hit/dead 차이가 약함
- [x] 렌더 보정: 8개 보스 패턴에 `boss-*` 모션 프로필과 전용 walk/attack/hit/dead 프레임 세트를 연결
- [x] 검수 보강: DOM `data-motion-profile`을 추가하고 render-check가 보스 전투에서 `boss-crusher` 프로필을 요구하도록 강화
- [x] 검증: `pnpm test` 204, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 적 프로필/콘솔 오류 0

## Phase 90-A 캐릭터 모션 프레임 진행 + 인앱 루프 보정 — 완료 (2026-06-17)

- [x] 재현: 인앱 브라우저 일반 전투 화면에서 hero `motionAge=0`, walk cell `128,192`가 실제 시간 대기 후에도 고정되어 누워/정지처럼 보일 수 있음
- [x] 렌더 보정: attack/skill 프레임을 one-shot 유지 시간 전체에 나눠 재생하고, hit/dead는 prone death 칸 없이 full-body hit→idle fallback으로 정착
- [x] 전투 보정: `motionTick` 없는 legacy attack/skill/hit 상태가 영원히 남지 않도록 idle로 정리
- [x] 루프 보정: 인앱에서 `requestAnimationFrame`이 멈춘 경우 interval fallback이 동일한 tick/render 경로를 실행
- [x] 검수 보강: render-check가 hero 시작/중간/정착 프레임 변화를 검사하고 e2e가 수동 advanceTime 없이 real-time tick 증가를 확인
- [x] 검증: `pnpm test` 207, `pnpm tsc --noEmit`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm sim:determinism`, `pnpm build`, 인앱 hero cell/배경 실시간 변화 및 콘솔 오류 0

## Phase 90-B 캐릭터 모션 재검수 — 완료 (2026-06-17)

- [x] 인앱 재확인: `http://127.0.0.1:1420/` 새로고침 후 hero cell이 실시간으로 변화하고, 캐릭터 박스/콘솔 오류 없음
- [x] 방향 검수: render-check의 heroMotionAction에서 walk 오른쪽, skill/hit/dead 왼쪽 `scaleX` 판정 통과
- [x] 상태 검수: attack/skill/hit/dead가 전용 effect/phase/cell을 사용하고, attack/skill/hit은 idle로 정착
- [x] 검증: `pnpm vitest run tests/domRenderer.test.ts tests/tick.test.ts`, `pnpm tsc --noEmit`, `node e2e/render-check.mjs`, `pnpm e2e`

## Phase 91-A 상자 자동개봉 룬/토글/쿨다운 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH Far North 계열 상자 자동개봉/쿨다운 대비 현재 구현은 수동 `openRewardChest`만 존재
- [x] 룬 보강: `일반 상자 자동개봉`, `보스 상자 자동개봉` 골드 룬을 추가하고 시스템 보너스로 해금
- [x] 보상 보강: 일반 300초, 보스/Act 보스 600초 쿨다운으로 자동개봉하고, 토글/저장/누적 자동개봉 수를 보존
- [x] UI/검수 보강: 룬 패널에 일반/보스 자동 버튼과 쿨다운 readback을 표시하고 render-check가 실제 자동개봉 증가를 검사
- [x] 검증: `pnpm test` 211, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm e2e` 3 passed, 인앱 룬 패널 확인

## Phase 92-A 펫 선택/동행 스프라이트 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 펫 패시브가 항상 적용되지만 펫 선택/배치 표면이 있고, 현재 구현은 패시브 카드 중심이라 동행 체감이 약함
- [x] 펫 보강: `PetState.active`와 `selectActivePet`을 추가해 해금 펫/지원자 펫 1마리를 동행으로 선택하고 저장 보존
- [x] UI/렌더 보강: 펫 패널에 `선택/선택됨` 버튼과 active 카드 표시를 추가하고, 선택 펫을 실제 애니메이션 스프라이트 `.dom-pet`으로 전투 화면에 렌더
- [x] 검수 보강: render-check가 드래곤 펫 선택 후 `supporter-dragon` 동행 DOM/스프라이트를 확인하고, 인앱 브라우저에서 박쥐→드래곤 선택 변경과 콘솔 오류 0 확인
- [x] 검증: `pnpm vitest run tests/pets_portal_mailbox.test.ts tests/save.test.ts`, `pnpm test` 212, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, `pnpm e2e` 3 passed

## Phase 93-A 전멸 상태 dead 모션 고정 회귀 차단 — 완료 (2026-06-17)

- [x] 재현/원인: 캐릭터 모션 테스트는 통과했지만 전멸 또는 오래된 저장 상태가 `dead` 모션에 머무르면 실제 화면에서 누워 정지한 캐릭터처럼 보일 수 있음
- [x] 렌더 보정: death를 `hit` 시작 → 짧은 전용 death collapse → 전신 idle settle로 단계화해 prone 셀이 장시간 남지 않도록 수정
- [x] 전투 보정: 파티 전멸 후 54tick이 지나면 영웅을 일부 HP로 부활시키고 idle 모션으로 복귀시켜 게임 루프가 멈추지 않게 함
- [x] 검수 보강: RED/GREEN 테스트로 death 중간 셀과 전멸 후 부활을 고정하고, render-check `heroMotionAction.pass=true` 및 인앱 브라우저 실전 `skill/cast` 샘플을 확인
- [x] 검증: `pnpm test` 213, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, web_game_client 플레이 캡처 확인

## Phase 94-A 원본식 보관함 9개 큐브 합성 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH Cube Synthesis는 같은 등급 9개를 상위 등급 1개로 바꾸는 파밍 루프인데, 현재 구현은 장착 장비 2개 강화형 합성만 존재
- [x] 상태 보강: `synthesizeStashItems` 추가, 보관함의 합성 가능 같은 등급 9개를 소비해 한 단계 높은 원본 등급 장비를 보관함에 생성
- [x] 성장 연결: 합성 결과를 `cube.fusions`, `bestFusionRank`, `obtainedRarities`에 반영해 Cube 레벨/합성 업적/파밍 목표와 이어지도록 함
- [x] UI/검수 보강: Cube 패널에 `보관합성` 버튼 추가, render-check `stashSynthesisAction.pass=true`로 enabled→클릭→Uncommon 보상까지 확인
- [x] 검증: `pnpm test` 215, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 브라우저 Cube 패널 버튼 확인

## Phase 95-A 원본 Rune of Awakening/두 번째 스킬 슬롯 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본은 50,000G `Rune of Awakening`으로 두 번째 액티브 스킬 슬롯을 여는데, 기존 구현은 저가 `스킬 교본` 슬롯 증가만 존재
- [x] 룬 보강: `rune-awakening`/`각성 룬` 골드 룬 추가, 50,000G, 1회 한정, `skillSlots +1`
- [x] 전투 보강: 첫 스킬이 쿨다운일 때 두 번째 슬롯 스킬이 실제 시전되는 RED/GREEN 테스트 추가
- [x] UI/검수 보강: 영어 `Rune of Awakening` 번역과 render-check 룬 구매 경로에 포함, 인앱 룬 패널 readback 확인
- [x] 검증: `pnpm test` 218, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`

## Phase 96-A 캐릭터 시선 행/데스 모션 재정정 — 완료 (2026-06-17)

- [x] 재현/원인: 인앱 화면은 `walk` 상태인데도 캐릭터가 누워 보였고, 이전 `y=192` 우향 판정이 실제 Puny 시트의 West 행이라 방향이 반대로 잡힘
- [x] 방향 보정: 10개 직업 idle/walk/attack/skill/hit/dead 프레임을 실제 East/source screen-right 행 `y=64`로 통일
- [x] 데스 보정: 사망 모션이 장시간 idle 셀로 돌아가 눕혀진 idle처럼 보이지 않도록 `hit -> dead -> dead hold`로 유지
- [x] 검수 보강: domRenderer 테스트와 render-check `heroMotionAction`을 `y=64`, 좌우 반전, attack/skill/hit/dead 셀 변화 기준으로 갱신
- [x] 검증: `pnpm test` 218, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `allEastRow=true`

## Phase 97-A TBH 하단 작업표시줄 스케일/바닥 정렬 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 작업 화면과 공존하는 tiny taskbar idle RPG인데, 현재 맵/영웅/몬스터가 724px 전체 높이를 점유해 MacBook 방치 감상에 부담이 큼
- [x] 렌더 보정: Image2 원본 배경은 `2172px 724px` 그대로 유지하되 하단 130px band만 노출하고, 지형을 `calc(100% + 101px)`로 내려 발밑에 깔리게 조정
- [x] 스케일 보정: 영웅 48px, 일반 적 40~61px 수준으로 축소하고, `WORLD_SCALE`을 1.6으로 낮춰 전투가 하단에 작게 모이도록 정리
- [x] 검수 보강: render-check에 `taskbarCompanion`을 추가해 world band, actor occupied height, max hero/enemy size, bottom gap, 배경 foot offset을 고정
- [x] 검증: `pnpm test` 219, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 하단 점유 85px/콘솔 오류 0

## Phase 98-A 보관함 자동분해/정렬/필터 전략 표면 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 loot/items/builds/Cube 파밍 판단이 핵심인데, 현재 보관함은 장비 리스트와 판매/분해 버튼에 가까웠음
- [x] 상태 보강: `autoSalvage`, 자동분해 등급, 슬롯 필터, 점수/희귀도/신규 정렬을 저장 상태에 추가하고 save version 33으로 보존
- [x] 파밍 안전 보강: 추천장착 시 교체된 기존 장비를 보관함으로 되돌리고, 자동분해가 Cube 9개 합성 재료를 먼저 보존하도록 수정
- [x] UI/검수 보강: 보관함 패널에 자동분해/등급/필터/정렬 칩과 장비 점수를 표시하고, render-check가 토글 상태와 실제 상자 드롭 자동분해를 확인
- [x] 검증: `pnpm test` 223, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 보관함 패널 정책 버튼 11/활성 3 확인

## Phase 99-A 보관함 overflow/추천 이유 + FX 포함 하단 점유 게이트 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH의 작은 taskbar 방치 감상과 loot/build 판단 대비, 꽉 찬 보관함 교체와 추천 이유, 보스 FX 점유 검수가 약했음
- [x] 파밍 보강: full stash에서 더 좋은 드롭은 가장 약한 장비를 밀어내고, 빌드 적합/핵심 스탯/세트/합성 재료 보호를 교체 가치에 반영
- [x] UI 보강: 보관함 장비마다 추천 직업, 점수 델타, `직업 적합/재감/원소` 같은 실제 이유를 표시해 자동장착 판단을 읽을 수 있게 함
- [x] 검수 보강: render-check에 stash overflow/advice 경로와 보스 라벨/스킬 FX 포함 `occupiedWithFx` 하단 점유 게이트를 추가
- [x] 검증: `pnpm test` 228, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 world 130px/hero 48px/enemy 54px/FX 포함 89px 확인

## Phase 100-A 장비 잠금 + 하단 full-viewport taskbar 고정 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH의 idle loot/build 전략 대비, 보관함 핵심 장비를 보호할 잠금이 없고 브라우저 높이 724px 초과 시 플레이 무대가 화면 중간처럼 보일 수 있었음
- [x] 파밍 보강: locked 장비는 자동분해, full stash overflow, 판매, 분해, 추천장착, Cube 보관합성 재료에서 제외되도록 연결
- [x] UI 보강: 보관함 카드에 잠금 배지와 잠금/보호 버튼을 추가하고, 잠금 상태에서는 추천장착·판매·분해 버튼을 비활성화
- [x] 하단 보정: body/stage를 100vh로 채우고 world band 96~116px, 영웅 43~48px, 일반 적 62px 이하 수준으로 축소해 화면 하단 바닥에 붙도록 정리
- [x] 검수 보강: render-check `stashLockAction`과 더 엄격한 `taskbarCompanion` 하단/크기 게이트 추가
- [x] 검증: `pnpm test` 235, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 1279x1324 stageBottomGap=0/bottomGap=6/occupied=85/콘솔 오류 0

## Phase 101-A Tauri 앱 창 바닥 고정 — 완료 (2026-06-17)

- [x] 재현/원인: 웹 렌더는 하단 band에 붙었지만 macOS Tauri 창 배치가 `visibleFrame.y + 150`으로 잡혀 실제 앱 띠가 화면 바닥에서 위로 뜰 수 있었음
- [x] 창 배치 보정: Cocoa `setFrame` 원점을 `visibleFrame.y` 그대로 사용하고, 높이는 260pt taskbar band로 제한해 플레이 화면을 바닥에 붙임
- [x] 회귀 방지: `overlay_bottom_y`, `overlay_band_height` 순수 함수와 Rust 단위 테스트를 추가해 임의 상단 보정 재유입을 차단
- [x] 검증: `cargo test`, `pnpm tsc --noEmit`, `pnpm build`, 브라우저 1279x720 실측 world `619..720`, hero bottom `715~719`

## Phase 102-A 빌드 프리셋 저장/불러오기 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 직업/스킬/아이템 조합과 빌드 전략이 핵심인데, 현재는 진형·스킬우선·보관함 정책·펫 선택을 한 번에 저장/복원하는 표면이 없었음
- [x] 상태 보강: `BuildPresetState`와 save version 35를 추가해 프리셋 3칸, 진형, 스킬 우선순위, 보관함 정책, 선택 펫을 저장/로드
- [x] UI 보강: 파티 패널에 `빌드 프리셋` 슬롯 3개와 저장/불러오기 버튼, 진형·정리정책·펫 요약을 추가
- [x] 검수 보강: render-check에 저장→진형 변경→불러오기→리더 복원 시나리오를 추가
- [x] 검증: `pnpm test` 239, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `buildPresetAction.pass=true`, `VERDICT PASS`

## Phase 103-A 인앱 오래된 세이브 하단 클램프 — 완료 (2026-06-17)

- [x] 재현/원인: render-check의 깨끗한 세이브는 하단 정렬 PASS였지만, 인앱 브라우저의 오래 실행된 로컬 세이브에서는 actor bottom이 화면 아래로 내려갈 수 있었음
- [x] 렌더 보정: `entityScreenRect`에서 x와 bottom을 stage 내부로 클램프해 오래된 y 드리프트/큰 몬스터도 화면 하단 밖으로 빠지지 않게 함
- [x] 회귀 방지: `clamps old vertical drift to the bottom edge` 테스트를 추가
- [x] 검증: `pnpm test` 240, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `bottomGap=0`, `world=1208..1324`, 콘솔 오류 0

## Phase 104-A 파티 장비 세트 일괄 추천장착 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 class/item/skill 빌드 조합이 핵심인데, 기존 보관함 추천장착은 개별 아이템 점수 위주라 파티 전체 장비 세트 최적화가 약했음
- [x] 전략 보강: `stashAutoEquipPlan`/`equipRecommendedStashSet` 추가, 원점수뿐 아니라 직업 선호 타입, 핵심 스탯, 세트 보너스까지 합산해 파티 업그레이드를 반복 선택
- [x] UI 보강: 보관함 상단에 `장비 전략` 줄과 `추천 일괄장착` 버튼을 추가하고, 업그레이드 수/총 이득/대상 직업을 표시
- [x] 회귀 방지: 낮은 원점수라도 직업 빌드에 맞으면 장착, 일괄 장착, 잠금 제외 테스트와 render-check `stashSetAction` 추가
- [x] 검증: `pnpm test` 243, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 보관함 `장비 전략/추천 일괄장착`, 하단 `bottomGap=0`, 콘솔 오류 0

## Phase 105-A 플레이 stage 자체 하단 band 고정 — 완료 (2026-06-17)

- [x] 재현/원인: actor/world는 하단에 붙었지만 `#stage`와 canvas가 100vh 전체를 차지해 플레이 화면 영역이 중앙/전체 화면처럼 인식될 수 있었음
- [x] 렌더 보정: `#stage`와 `#game-canvas` 높이를 하단 전투 band로 제한하고 bottom anchor를 명시해 플레이 레이어 자체를 화면 하단에 고정
- [x] 회귀 방지: render-check `taskbarCompanion`에 `stageIsBottomBand` 게이트를 추가해 full-height stage 재유입을 실패 처리
- [x] 검증: `pnpm test` 243, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `stage h=220/top=1104/bottomGap=0`

## Phase 106-A 장기 방치 soak 안정성 게이트 — 완료 (2026-06-17)

- [x] 부족분 확정: 원본 TBH는 오래 켜두는 taskbar idle 게임인데, 기존 검수는 60초 전투/상호작용 중심이라 DOM·이펙트·저장 크기 장기 안정성 근거가 약했음
- [x] 검수 보강: render-check `idleSoakAction` 추가, 별도 깨끗한 페이지에서 240초 가상 방치 후 actor 수, stage child 수, floats/effects, save bytes, 하단 band를 샘플링
- [x] 안정화: 기존 `runeAction`의 50,000G `rune-awakening` 구매가 파밍 시간에 따라 누락될 수 있어 실제 rank 도달 확인과 골드 확보 루프를 보강
- [x] 검증: `pnpm test` 243, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`, soak after `stageChildren=33`, `floats=7`, `effects=1`, `saveBytes=10178`, 인앱 오류 0

## Phase 107-A 하단 HUD/taskbar 정렬 회귀 수정 — 완료 (2026-06-17)

- [x] 재현/원인: 전투 stage와 actor는 화면 하단에 붙었지만 목표 카드와 패널 도크가 top anchor라 전체 플레이 UI가 중앙/상단에 떠 보였음
- [x] UI 보정: `#goal-feed`와 `#panel-dock`을 하단 band로 이동하고, 패널 오픈 시 목표 카드 오른쪽 여백을 예약해 패널과 겹치지 않게 함
- [x] 회귀 방지: render-check `taskbarCompanion`에 `floatingUiInBand`와 dock UI rect를 추가해 상단 HUD 재유입을 실패 처리
- [x] 검증: `pnpm test` 243, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `stage bottomGap=0`, 목표 카드 `t=1117`, 도크 `t=1114`, 콘솔 오류 0

## Phase 108-A 후반 보스 상자 희귀도 floor — 완료 (2026-06-17)

- [x] 결손 확인: 후반 보스/액트보스 상자도 낮은 RNG roll이면 Common 장비가 나와 난이도 상승과 파밍 보상 체감이 약했음
- [x] 보상 보정: 일반 상자는 기존 곡선을 유지하고, boss/act boss 상자만 난이도별 최소 희귀도를 적용
- [x] 회귀 방지: `makeItemAtLeastRarity`와 후반 boss/act boss/normal chest 테스트로 상위 roll 보존과 일반 상자 미상속을 고정
- [x] 검증: targeted 29 passed, `pnpm test` 247, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`

## Phase 109-A 보스 상자 pity 누적 보장 — 완료 (2026-06-17)

- [x] 결손 확인: 보스 상자 floor는 생겼지만 반복 보스 파밍이 다음 고등급 장비로 이어지는 누적 보장/표면이 없었음
- [x] 밸런스 보정: boss/act boss 공유 `bossPity`를 추가하고 6/12/20/30개에서 Arcana/Beyond/Celestial/Divine 최소 등급을 부여, Beyond+ 획득 시 리셋
- [x] UI/저장 보강: save version 36, `다음 장비` 목표 카드에 `보스 보정 n/m` 표시, 영어 `Boss pity` 토큰 추가
- [x] 회귀 방지: boss pity floor/reset/increment/normal chest 미상속, goal detail, reward save, localize 테스트 추가
- [x] 검증: `pnpm vitest run tests/rewards.test.ts tests/goals.test.ts tests/save.test.ts tests/localize.test.ts` 51 passed

## Phase 110-A actor 세로 드리프트 하단 고정 — 완료 (2026-06-17)

- [x] 재현/원인: `#stage`/canvas는 하단 band였지만 오래 실행된 인앱 세이브에서 일부 영웅 bottom이 stage 하단보다 70px 이상 위에 떠 플레이가 가운데처럼 보였음
- [x] 렌더 보정: `entityScreenRect`가 actor bottom을 taskbar floor 8px 이내로 끌어내리게 해 영웅/몬스터가 항상 하단 바닥에 깔리도록 정리
- [x] 회귀 방지: 위쪽 세이브 드리프트 단위 테스트와 render-check `allActorsGrounded/maxActorBottomGap` 게이트 추가
- [x] 검증: `pnpm test` 251, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `maxActorBottomGap=8`, `VERDICT PASS`

## Phase 111-A 시장 수요/고희귀 선적 프리미엄 — 완료 (2026-06-17)

- [x] 결손 확인: Steam 원본의 Market/고희귀 거래 축 대비 로컬 거래소는 itemScore 고정 가격이라 선적 판단 맛이 약했음
- [x] 경제 보강: `marketQuote` 추가, rarity/affix/set/tuned 상태로 demand와 buy/instant/ship 가격을 산출
- [x] UI 보강: 거래소 카드와 판매/선적 버튼, 선적 대기열에 `시장 <rarity> xN.NN`, 즉시판매가, 선적가를 표시
- [x] 회귀 방지: market quote/ship price 단위 테스트와 render-check `quoteVisible` 게이트 추가
- [x] 검증: `pnpm test` 253, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`

## Phase 112-A 목표/패널 도크 ground 밀착 — 완료 (2026-06-17)

- [x] 재현/원인: stage/actor/world bottom gap은 0이었지만 목표 카드와 패널 버튼줄이 world top보다 58~80px 위에 떠 플레이 화면이 중앙처럼 보였음
- [x] UI 보정: `--ground-ui-bottom`을 추가하고 `#goal-feed`/`#panel-dock`을 바닥 레이어 14px 위로 낮춤
- [x] 회귀 방지: render-check `floatingUiGrounded`와 `dockToGroundGap` 추가로 보조 UI가 ground에서 32px 넘게 뜨면 실패 처리
- [x] 검증: 인앱 1279x1324 `stageBottom=0`, `actorBottom=0`, `goalToGround=14`, `dockToGround=14`, 콘솔 오류 0

## Phase 113-A 플레이 레이어 viewport 하단 고정 — 완료 (2026-06-17)

- [x] 재현/원인: 하단 band 수치는 맞았지만 stage/canvas/HUD가 `absolute`라 창/문서 기준이 흔들리면 플레이 화면이 가운데처럼 보일 수 있었음
- [x] UI 보정: `#stage`, `#game-canvas`, reward/goal/dock/panel 레이어를 모두 viewport 기준 `fixed`로 통일
- [x] 회귀 방지: render-check `fixedLayers` 게이트를 추가해 stage/canvas/HUD가 fixed가 아니면 실패 처리
- [x] 검증: `pnpm test` 253, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `fixedLayers=true`, `stageBottomGap=0`, `bottomGap=1`, `VERDICT PASS`

## Phase 114-A 시장 선적 유찰/반송 정산 — 완료 (2026-06-17)

- [x] 결손 확인: Steam 원본의 Market/거래 재미 대비 로컬 선적은 대기 후 100% 판매라 파밍 장비를 시장에 던지는 전략성이 약했음
- [x] 경제 보강: `marketShipSettlement`를 추가해 수요별 판매 성공률을 적용하고, 유찰 장비는 `선적 반송` 우편으로 원본 옵션/세트/각성/장식을 보존해 돌려줌
- [x] UI 보강: 거래소 카드, 판매/선적 버튼, 선적 대기열에 `성공률 NN%`를 표시해 즉시판매와 선적 리스크를 비교할 수 있게 함
- [x] 회귀 방지: 유찰 무손실, 고수요 payout cap, 오래된 save의 pending shipment 중복 반송 방지, render-check `chanceVisible` 게이트 추가
- [x] 검증: `pnpm vitest run tests/market.test.ts tests/save.test.ts tests/localize.test.ts` 44 passed, `pnpm test` 256, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `chanceVisible=true`, `OFFSCREEN_COUNT 0 / 4`, `VERDICT PASS`, 인앱 stage/canvas/world/actor bottom gap 0, 콘솔 오류 0

## Phase 115-A 보관함 장비 직접 선적 — 완료 (2026-06-17)

- [x] 결손 확인: 원본식 loot/items/Market trade 축 대비 로컬 보관함은 장비를 먼저 장착해야만 선적 가능해 파밍품을 바로 거래 루프로 보내는 맛이 약했음
- [x] 경제 보강: `listItemOnShip` 공통 함수를 분리하고 `listStashItemOnShip`을 추가해 보관함 장비를 장착 없이 선적 대기열로 이동
- [x] UI 보강: 보관함 카드에 `선적 가격 · 성공률` 버튼을 추가하고 잠금 장비/선적 슬롯 부족 시 비활성화
- [x] 회귀 방지: 직접 선적, 잠금 차단, 4슬롯 차단, 기존 장착 선적 슬롯 회귀 테스트와 render-check `stashShipAction` 추가
- [x] 검증: `pnpm vitest run tests/stash.test.ts tests/market.test.ts tests/save.test.ts` 54 passed, `pnpm test` 258, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `stashShipAction.pass=true`, `OFFSCREEN_COUNT 0 / 4`, `VERDICT PASS`, 인앱 하단 bottom gap 0, 콘솔 오류 0

## Phase 116-A tall viewport 하단 밀착 + 시장 수요 변동 이벤트 — 완료 (2026-06-17)

- [x] 하단 결손 확인: 현재 인앱 1279x1324에서는 stage/actor bottom gap 0이지만, render-check는 724px 위주라 큰 세로 화면 회귀를 별도 실패 처리하지 못했음
- [x] 회귀 방지: `tallViewportAction`을 추가해 1279x1324에서 `stageBottomGap=0`, `actorBottomGap=0`, `bottomBand=true`를 직접 검수
- [x] 경제 보강: `marketDemandEvent`/`marketQuoteForState`로 tick별 인기 슬롯을 순환시키고, 구매가/즉시판매가/선적가/성공률을 상태 기반으로 통일
- [x] UI 보강: 거래소 요약과 카드에 `인기 <슬롯> +18% · 전환 nT`, 수요 보너스 가격/성공률을 표시하고 선적 등록 시 수요 보너스를 저장
- [x] 검증: targeted 46 passed, `pnpm test` 260, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`/`tallViewportAction.pass=true`/`trendVisible=true`, 인앱 1279x1324 `stageBottomGap=0`/`actorBottomGap=0`, 콘솔 오류 0

## Phase 117-A 보관함 수요 일괄선적 — 완료 (2026-06-17)

- [x] 결손 확인: 보관함 직접 선적은 1개씩만 가능해 원본식 방치 파밍/시장 전략 루프가 느렸음
- [x] 경제 보강: `stashShipPlan`/`listRecommendedStashItemsOnShip`으로 잠금 장비를 보호하고 현재 인기 슬롯, 선적가, 점수 순으로 남은 선적 칸만큼 일괄 등록
- [x] UI 보강: 보관함 상단에 `수요 선적` 행과 `수요 일괄선적` 버튼을 추가해 추천 개수, 인기 슬롯, 예상 선적가를 표시
- [x] 회귀 방지: 잠금/선적 슬롯 가득참/인기 슬롯 우선순위 테스트와 render-check `stashBatchShipAction` 추가, 기존 render-check 플래키 판정 안정화
- [x] 검증: `pnpm test` 262, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 3 passed, `node e2e/render-check.mjs` `VERDICT PASS`/`stashBatchShipAction.pass=true`, 스크린샷 `screenshots/04i-stash-batch-ship.png` 확인

## Phase 118-A 패널/도크 플레이 밴드 침범 제거 — 완료 (2026-06-17)

- [x] 재현/원인: stage/actor는 화면 하단에 붙었지만 큰 패널과 도크가 stage 위에 겹쳐 게임 화면이 가운데에 떠 보였음
- [x] UI 보정: `--play-band-size`를 기준으로 `#party-panels`, `#panel-dock`, `#goal-feed`를 플레이 밴드 위로 분리하고 stage 높이를 taskbar형 190px 이하로 조정
- [x] 회귀 방지: Playwright `panels stay above the bottom play band` 테스트와 render-check `floatingUiAboveBand`/`dockToStageGap` 기준을 추가
- [x] 검증: 신규 테스트 RED→GREEN, `pnpm test` 262, 인앱 1279x1324 `actorBottomGap=0`, `panelToStageGap=12`, `dockToStageGap=10`, `goalToStageGap=10`

## Phase 119-A 보관함 자동선적 정책 — 완료 (2026-06-17)

- [x] 결손 확인: 원본 TBH의 taskbar idle/Trade Ship/Market 루프 대비 수요 일괄선적이 수동이라 방치 중 보관함을 자동 거래로 순환시키지 못했음
- [x] 경제/전략 보강: `autoShip`, `processStashAutoShip`, `toggleStashAutoShip`으로 안전 후보만 선적하고 잠금/업그레이드/합성재료 보호, 선적 슬롯 제한을 지킴
- [x] UI/저장 보강: 보관함 정책에 `자동선적` 토글을 추가하고 tick 자동 실행, build preset/save/localize/window hook에 연결
- [x] 회귀 방지: autoShip 토글/안전 선적/보호 테스트와 render-check `stashAutoShipAction`을 추가
- [x] 검증: `pnpm test` 265, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 4 passed, `node e2e/render-check.mjs` `VERDICT PASS`/`stashAutoShipAction.pass=true`

## Phase 121-A 패널 클릭 안정화 + 컴팩트 레이아웃 회귀 수정 — 완료 (2026-06-18)

- [x] 재현/원인: 매 프레임 패널 DOM을 재생성해 고용 등 버튼이 클릭 중 detached 되었고, 작은 화면에서는 grid/dock/goal/panel 겹침이 있었음
- [x] UI 보정: 패널은 force 이벤트에서만 shell을 재렌더하고 프레임 루프는 status만 갱신하도록 분리, grid overflow와 dock wrap을 보정
- [x] 회귀 방지: held mouse recruit, wheel/scroll, compact overlap, narrow dock Playwright 테스트 추가
- [x] 검증: `pnpm e2e` 10 passed, `node e2e/render-check.mjs` `VERDICT PASS`/`consoleErrors=0`/`OFFSCREEN_COUNT 0`

## Phase 122-A 무료 배포 경계 + 런타임 오디오/아이콘 정리 — 완료 (2026-06-18)

- [x] 자산 게이트: 런타임 PNG/WAV import와 generated backdrop이 `CREDITS.md`에 등재되지 않으면 실패하는 테스트 추가
- [x] 문서/메타: 무료 배포 문서, README, package license field, PROGRESS 자산 문구를 현재 소스 경계에 맞게 정리
- [x] 아이콘: 기본 프레임워크 아이콘을 프로젝트 로컬 생성 앱 아이콘 세트로 교체
- [x] 오디오 안정화: SFX player pool로 WebMediaPlayer 과다 생성 오류를 차단하고 파일 기반 샘플 재생을 유지
- [x] 검증: asset credits 2 passed, `pnpm test` 271, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 10 passed, render-check PASS

## Phase 124-A 고용 경제/전투 밸런스/보스 패턴 보강 — 완료 (2026-06-18)

- [x] 결손 확인: 용병 고용은 비용/진행 제한이 없었고, 마법 기본 광역타는 보조 대상에도 100% 피해를 줬으며, 보스는 8패턴 반복이었음
- [x] 고용 보강: `recruitClassInState`와 `recruitmentOffer`로 단계 조건, 계약금, 버튼 비활성, UI 조건 문구를 연결
- [x] 전투 보강: 마법/소서러 기본 광역타는 주 대상 100%, 보조 대상 falloff 피해로 조정해 근접/원거리 조합 선택 여지를 늘림
- [x] 보스 보강: 보스 패턴을 12개로 늘리고 신규 패턴의 전투 효과, 드랍 타깃, 화면 FX 매핑을 연결
- [x] 검증: `pnpm test` 275, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 12 passed, `node e2e/render-check.mjs` `VERDICT PASS`/콘솔 오류 0/화면 밖 UI 0

## Phase 125-A 고용 버튼 상태/클릭 오해 방지 — 완료 (2026-06-18)

- [x] 재현/원인: 실제 클릭은 동작했지만 조건 미달 고용 버튼이 초록색 `고용`으로 보여, 비활성 상태가 클릭 오류처럼 보였음
- [x] UI 보강: 고용 가능 버튼은 `고용 nG`, 불가 버튼은 `골드 부족`/`지역 부족`/`조건 미충족`으로 표시하고 회색 `not-allowed` 상태로 분리
- [x] 회귀 방지: `locked roster recruit buttons explain why they cannot be clicked` Playwright 테스트를 RED→GREEN으로 추가
- [x] 검증: `pnpm test` 275, `pnpm tsc --noEmit`, `pnpm build`, `pnpm e2e` 13 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 기사 고용 클릭 성공/콘솔 오류 0

## Phase 126-A 방치 파밍 자동개봉 체감 보강 — 완료 (2026-06-18)

- [x] 결손 확인: 자동개봉 쿨다운이 일반 300초/보스 600초라 300초 방치에서도 보관함 장비 변화가 거의 보이지 않았음
- [x] 파밍 보강: 일반 자동개봉을 90초마다 최대 5개, 보스 자동개봉을 180초마다 1개로 조정해 상자→장비→보관함 전환을 빠르게 함
- [x] 회귀 방지: 3분 이내 자동개봉 재개와 일반 상자 배치 개봉 테스트를 RED→GREEN으로 추가
- [x] 검증: `pnpm test` 277, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 13 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 300초 샘플 `autoOpened=18`/`stash=12`

## Phase 127-A 슬레이어 함정 픽 완화 + 인앱 고용 재검증 — 완료 (2026-06-18)

- [x] 결손 확인: 근접 암살자 슬레이어는 원거리 딜러보다 위험한 위치에 서는데 생존/회전 보상이 낮아 선택 함정이 되었음
- [x] 밸런스 보강: 슬레이어 체력/방어/사거리/기본 회전과 `처형` 쿨다운/배율을 소폭 상향
- [x] 회귀 방지: 근접 딜러 effective health와 처형 회전/배율 테스트를 RED→GREEN으로 추가
- [x] 인앱 확인: `#party-panels` 기준으로 소서러 `고용 1800G` 실제 클릭 성공, 고용 버튼 제거 및 편성 버튼 5개 생성 확인
- [x] 검증: `pnpm test` 279, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 13 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `worldBottom=0`

## Phase 129-A 보스 즉사 패턴 완화 — 완료 (2026-06-18)

- [x] 결손 확인: `executioner`/`bombardier`는 기본타 직후 패턴 추가타가 같은 틱에 들어가 풀피 선두가 즉사할 수 있었음
- [x] 전투 보강: 보스 패턴 추가타는 기본타와 별도로 최대 체력 15% 생존선을 남기고, 기본타 자체의 위험도는 유지
- [x] 회귀 방지: 두 spike 패턴의 첫 타격 후 생존 여지를 보장하는 보스 테스트를 RED→GREEN으로 추가
- [x] 검증: targeted 17 passed, `pnpm test` 280, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 13 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 파티 패널/하단 `worldBottom=0`

## Phase 130-A 도크 클릭 혼동 제거 + 보스 애니메이션 fallback 차단 — 완료 (2026-06-18)

- [x] 재현/원인: `P` 용병 고용은 실제 동작했지만 한 글자 도크 때문에 `M`을 용병으로 오해하기 쉬웠고, 일부 신규 보스 패턴은 애니메이션 매핑이 없어 작은 타일로 떨어졌음
- [x] UI 보강: 도크 버튼을 `파티/장비/스킬/거래...` 한글 라벨과 `aria-label/title`로 교체하고 클릭 영역을 34x28 이상으로 확대
- [x] 렌더 보강: `summoner/bombardier/frostbinder/executioner` 보스 프레임·스케일·필터를 추가해 fallback 타일을 제거
- [x] 회귀 방지: 도크 라벨 구분, 고용 held click, 12개 보스 패턴 프레임 테스트와 render-check seed 안정화를 추가
- [x] 검증: `pnpm test` 281, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 14 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `파티`/`거래` 클릭 성공

## Phase 131-A 보충 몬스터 pack 문법 + 모바일 버튼 검증 보강 — 완료 (2026-06-18)

- [x] 재현/원인: 후반 pack 전투에서 일부 몬스터만 남은 뒤 보충될 때 단순 생존 수 offset으로 역할이 틀어질 수 있었음
- [x] 전투 보강: 일반 몬스터에 `packId`/`packRoleIndex`를 저장하고, 생존 pack의 빠진 역할 슬롯만 정확히 보충하도록 변경
- [x] 회귀 방지: 중간/후열 결손, 생존 배열 순서 변경, nextEnemyId 증가를 검증하는 spawn 테스트 3개를 추가
- [x] 버튼 검증 보강: 모바일 13개 도크 패널 클릭+콘솔 오류 없음, 모바일 고용 버튼, 모바일 보관함 스크롤 후 판매 버튼 E2E를 추가
- [x] 검증: `pnpm test` 284, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 17 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `거래`/`보관`/보관 필터 클릭 성공

## Phase 132-A 용병 고용/편성 버튼 실클릭 명확화 — 완료 (2026-06-18)

- [x] 재현/원인: 인앱 파티 패널 클릭 이벤트는 동작했지만 숫자-only `1..5` 편성 버튼과 이미 고용된 상태의 버튼 전환이 클릭 실패처럼 보였음
- [x] UI 보강: 편성 버튼을 `S1..S5`로 표시하고 `현재/편성 + 직업 + 슬롯` title/aria-label을 추가해 고용/편성 상태를 구분
- [x] 회귀 방지: 스크롤 보정 없는 실제 좌표 클릭으로 `고용`→`S1 편성`까지 검증하는 Playwright 테스트를 추가
- [x] 검증: `pnpm e2e` 17 passed, `pnpm test` 284, `pnpm tsc --noEmit`, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `S1..S5` 반영/편성 클릭 복구/콘솔 오류 0

## Phase 133-A 거래소 수요 히스토리/알림 보강 — 완료 (2026-06-18)

- [x] 결손 확인: 거래소가 현재 인기 슬롯과 전환 시간만 보여 직전 수요 흐름을 보고 파밍/선적 전략을 세우기 어려웠음
- [x] 게임성 보강: `marketDemandHistory`로 현재/이전 수요 사이클을 계산하고 거래소 패널 `최근 수요` 칩에 현재/이전 슬롯과 보너스를 표시
- [x] 회귀 방지: 시장 단위 테스트, 모바일 거래소 `최근 수요`+갱신 클릭 E2E, render-check `historyVisible` 게이트를 추가
- [x] 검증: `pnpm test` 285, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 18 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 거래소 `최근 수요`/갱신 클릭 성공

## Phase 134-A 고용 잠김 버튼 클릭 피드백 — 완료 (2026-06-18)

- [x] 재현/원인: 조건 미충족 고용 버튼은 라벨로 이유를 보여도 disabled라 실제 클릭이 막혀 사용자가 버튼 고장으로 느낄 수 있었음
- [x] UI 보강: 고용 불가 버튼을 클릭 가능한 안내 버튼으로 바꾸고, 클릭 시 패널 헤더에 `직업: 골드 부족/지역 부족` 이유를 짧게 표시
- [x] 회귀 방지: 잠김 고용 버튼이 enabled 상태로 클릭되고 상태 메시지가 뜨는 Playwright 테스트를 추가
- [x] 검증: `pnpm test` 285, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 18 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 편성/거래 버튼 실클릭 성공/콘솔 오류 0

## Phase 135-A 고희귀 장비 비교/추천 행동 UX — 완료 (2026-06-18)

- [x] 결손 확인: 보관함 카드가 추천 대상과 점수 변화는 보여도 현재 착용품 이름, 순수 점수 차이, 즉시 행동이 한눈에 안 보였음
- [x] UX 보강: `stashItemAdvice`에 `currentItem/rawGain`을 추가하고, `stashRecommendedAction`으로 장착/선적/보관 추천 행동을 기존 stash 로직에서 파생
- [x] UI 보강: 보관함 카드에 `추천 행동` 줄과 `교체 <현재 장비> · 비교 current→score (+rawGain)` 줄을 추가
- [x] 회귀 방지: stash 단위 테스트와 모바일 보관함 E2E에서 추천 행동/비교 줄 노출을 검증
- [x] 검증: `pnpm test` 287, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 18 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 보관함 `추천 행동`/`비교` 표시 확인

## Phase 136-A 파티 버튼 클릭 피드백 — 완료 (2026-06-18)

- [x] 재현/원인: 고용/편성 버튼은 실제로 동작해도 결과가 패널 상태 작은 글자에 묻히거나 편성 버튼 상태 변화만 보여 클릭 실패처럼 느껴졌음
- [x] UI 보강: 패널 내부 `[data-panel-notice]` 알림을 추가해 고용 성공/차단 이유와 `직업: S번호 편성` 결과를 바로 표시
- [x] 회귀 방지: 고용 성공, 골드 부족 안내, 편성 visible-point 클릭 후 패널 알림이 뜨는 Playwright 테스트를 RED→GREEN으로 추가
- [x] 검증: `pnpm test` 287, targeted 39, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 19 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `전사: S2 편성`/콘솔 오류 0

## Phase 137-A 패널별 스크롤 위치 정책 — 완료 (2026-06-18)

- [x] 재현/원인: 긴 파티/보관함 패널을 스크롤한 뒤 다른 패널을 보고 돌아오면 기존 위치가 0으로 리셋되어 작업 흐름이 끊겼음
- [x] UX 보강: 새 패널은 상단에서 시작하고, 이미 보던 패널로 돌아오면 이전 스크롤 위치를 복원하는 패널별 정책을 고정
- [x] 구현: `panelScrollPositions`와 `nextPanelScrollTop`으로 같은 패널 frame update 보존, 패널 전환 상단 시작, 패널 복귀 위치 복원을 분리
- [x] 회귀 방지: live frame update, 새 패널 상단 시작, 기존 패널 복귀 스크롤 복원 E2E를 함께 검증
- [x] 검증: `pnpm test` 287, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 21 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 party→settings→party 스크롤 복원 확인

## Phase 138-A 파티 장비 줄 파밍 판단 보강 — 완료 (2026-06-18)

- [x] 재현/원인: 파티 패널 장비 줄이 슬롯+이름만 보여 방치 중 고희귀 장비를 착용했는지, 점수가 얼마나 높은지 바로 판단하기 어려웠음
- [x] 서브에이전트 감사: 기존 Lovelace/Heisenberg 감사가 보관함 추천 행동은 보강됐지만 파티 장비 줄의 희귀도/점수/스탯 요약이 비어 있음을 지적
- [x] UI 보강: `renderEquipRow`에 `Cosmic · 점수 N` 메타와 상위 2개 장비 스탯 칩을 추가하고, 기존 패널 스타일 안에서 접히도록 `.equip-meta`/`.equip-stats`를 연결
- [x] 회귀 방지: `party equipment rows show rarity score and key stats` E2E를 RED→GREEN으로 추가하고 기존 클릭/스크롤 7개 경로와 전체 overlay 22개를 재검증
- [x] 검증: `pnpm test` 287, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `pnpm e2e` 22 passed, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 장비 줄 `Cosmic · 점수`/스탯 readback 및 콘솔 오류 0

## Phase 139-A 고용 완료/전투 도크 held-click 안정화 — 완료 (2026-06-18)

- [x] 재현/원인: 전원 고용된 세이브에서는 `고용` 버튼이 사라져 클릭 실패처럼 보였고, 전투 도크는 frame update 중 `innerHTML` 재생성으로 down/up 클릭을 잃을 수 있었음
- [x] UI 보강: 고용된 용병 카드에 `고용 완료`를 표시하고, 슬롯 버튼을 `현재 S1`/`편성 S1`처럼 행동과 상태가 같이 보이도록 변경
- [x] 입력 보강: `combatDock`은 HTML이 바뀔 때만 갱신하고, pointer down/up 사이 액션을 보존해 일시정지/강타 held-click이 안정적으로 실행되게 함
- [x] 회귀 방지: `fully hired roster keeps action labels explicit`, `combat dock accepts held mouse clicks during frame updates` E2E를 RED→GREEN으로 추가
- [x] 검증: `pnpm e2e` 24 passed, `pnpm test` 287, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `고용 완료`/`x1 · 1`/콘솔 오류 0

## Phase 140-A 직업 추천 기반 자동장착 — 완료 (2026-06-18)

- [x] 재현/원인: 파티/보관함에는 직업별 추천 장비가 보였지만, 드랍/우편 보상 `autoEquipBest`는 원점수만 봐서 마법사가 높은 점수 활을 계속 드는 등 전략 표면과 실제 파밍이 어긋났음
- [x] 장비 보강: 자동장착 점수에 `classBuildPlan` 선호 타입과 핵심 스탯 보너스를 반영해 낮은 원점수라도 직업 빌드에 맞는 장비가 선택되게 함
- [x] 회귀 보정: 우편 검 보상 테스트를 0번 슬롯 고정이 아니라 검을 잘 쓰는 전사 장착 기준으로 바꾸고, class build RED→GREEN 테스트를 추가
- [x] 검증: `pnpm exec vitest run tests/classBuilds.test.ts`, `pnpm test` 288, `pnpm tsc --noEmit`, `pnpm sim:determinism` PASS, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`

## Phase 141-A 장착품 직접 액션/버튼 실클릭 보강 — 완료 (2026-06-18)

- [x] 재현/원인: 장비 패널의 착용 중 장비는 이름/스탯만 보여 보관·판매·선적·분해 루프가 바로 이어지지 않았고, 버튼 클릭 성공 여부를 화면에서 판단하기 어려웠음
- [x] 상태 보강: `stashEquippedItem`을 추가해 착용 장비를 안전하게 보관함으로 이동하고, 잘못된 hero index도 보정된 슬롯 기준으로 처리
- [x] UI 보강: 인벤토리 장비 카드에 `보관/선적/판매/분해` 버튼과 시장가 줄을 추가해 보관함/거래소/큐브 액션을 같은 클릭 표면에서 실행
- [x] 회귀 방지: 장비 패널 버튼 4종의 상태 변화 E2E와 보관함 가득 참 단위 테스트를 RED→GREEN으로 추가
- [x] 검증: `pnpm test` 290, `pnpm tsc --noEmit`, `pnpm e2e` 26 passed, `pnpm sim:determinism` PASS, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `보관` 클릭 후 보관함 이동/파티 편성 클릭 성공/콘솔 오류 0

## Phase 142-A 스킬 로드아웃/버튼 실클릭 보강 — 완료 (2026-06-18)

- [x] 재현/원인: 인앱 현재 세이브는 전원 고용 상태라 `고용` 버튼 대신 `고용 완료/편성`이 보였고, 스킬 패널은 S1 기본 버튼도 클릭 가능해 눌러도 변화가 없는 표면이 있었음
- [x] 전투 보강: 힐/버프 첫 슬롯이 조건 불충족이면 다음 준비 슬롯으로 fallback해 사제/성기사/드루이드 3슬롯 로테이션이 멈추지 않게 함
- [x] UI 보강: 스킬 카드에 `활성 n/3`, `S1..S3`, `잠금` 칩을 표시하고, 현재 S1 스킬 버튼은 disabled, 나머지는 `S1 우선` 액션으로 정리
- [x] 회귀 방지: 지원 직업 fallback 단위 테스트와 420px 실제 좌표 클릭 기반 스킬 우선순위 E2E를 RED→GREEN으로 추가
- [x] 검증: `pnpm test` 291, `pnpm tsc --noEmit`, `pnpm e2e` 28 passed, `pnpm sim:determinism` PASS, `pnpm build`, `node e2e/render-check.mjs` `VERDICT PASS`, 인앱 `전사: S1 편성`/`S1 회전베기`/콘솔 오류 0

## Phase 143-A 신규 시작/난이도/보상 루프 — 완료 (2026-06-18)

- [x] 결손 확인: 첫 실행부터 기본 파티/펫/보상이 보이고, 서포터 보상이 기본 성장 속도를 과하게 밀어주며, 패널 버튼이 frame update 중 detached될 수 있었음
- [x] 시작 플로우: `RosterState.started`와 스타터 선택 UI를 추가해 캐릭터 선택 전에는 파티/펫/적/보상/도크가 비어 있게 분리
- [x] 밸런스 보정: 적 HP/공격/방어와 레벨 필요 경험치를 올리고 kill/chest 보상 및 서포터 보너스 적용 범위를 낮춤
- [x] UX/검수 보강: 패널 pointer 클릭 안정화, `[hidden]` 강제 숨김, `?fresh=1` 무저장 미리보기, 적 스케일 하향, render-check QA 저장 분리
- [x] 검증: `pnpm tsc --noEmit`, 전체 vitest 292, 클릭 E2E 4 passed, `node e2e/render-check.mjs` VERDICT PASS, 인앱 브라우저 `?fresh=1` readback

## Phase 144-A 장비 출처/보스 파밍 목표 루프 — 완료 (2026-06-18)

- [x] 결손 확인: 장비가 어느 지역/보스/상자/드랍에서 왔는지 장착·보관·거래·우편에서 역추적할 수 없었음
- [x] 상태 보강: `ItemProvenance`와 save v37을 추가하고 상자/몬스터/거래소 생성품에 지역·루트·보스·드랍 목표를 저장
- [x] 게임 루프 보강: 비업그레이드 몬스터 드랍도 사라지지 않고 보관함에 남으며 드랍 로그가 유지되도록 수정
- [x] UI 보강: 파티 장비줄, 보관함, 거래소, 선적, 우편, 보상 피드에 `출처` 줄을 표시하고 다음 보스 목표에 추천 직업/장비 타입 연결
- [x] 검증: `pnpm test` 294, `pnpm tsc --noEmit`, `pnpm build`, overlay E2E 30 passed, `node e2e/render-check.mjs` VERDICT PASS

## Phase 145-A 적 난이도/보상 억제 밸런스 루프 — 완료 (2026-06-18)

- [x] 재현/원인: 레벨 1 처치 EXP 6/G2, 일반 상자 EXP 12 등 초반 보상과 상자 보상이 성장 속도를 과하게 밀었음
- [x] 난이도 보강: 적 단계 HP/공격/방어 곡선과 엘리트 등장률을 올려 후반 일반몹·보스가 장비 파밍을 요구하도록 조정
- [x] 보상 보정: 일반 처치 EXP 4/G1, 일반 상자 EXP 5 수준으로 낮추고 보스 처치/상자/오프라인 보상 배율을 축소
- [x] 검수 보강: 영어 출처 라인 번역, render-check의 우편 구매/업적 시드 reload 덮어쓰기 문제를 함께 수정
- [x] 검증: `pnpm test` 295, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, overlay E2E 30 passed, `node e2e/render-check.mjs` VERDICT PASS/OFFSCREEN 0

## Phase 146-A 인앱 표시 불일치/새 게임/초반 경제 재검수 — 완료 (2026-06-18)

- [x] 재현/원인: 인앱 브라우저 루트는 오래된 고레벨 localStorage 세이브를 보여 현재 구현의 신규 시작 상태와 달라 보였음
- [x] UX 보강: 설정 패널 `새 게임` 버튼과 `window.resetGameSave`를 추가해 저장 삭제 후 즉시 캐릭터 선택/0G/무파티 상태로 돌아가게 함
- [x] 밸런스 보정: 보스 상자 장비 품질, Trade Ship 120초 대기/낮은 성공률, 오프라인 보상을 낮춰 초반 장비 파밍과 보스 벽을 살림
- [x] 검수 보강: `?fresh=1` 인앱 readback, 새 게임 E2E, 초반 90초/선적/오프라인 밸런스 테스트, render-check 시장 대기 시간 검증을 추가
- [x] 검증: `pnpm test` 299, `pnpm tsc --noEmit`, `pnpm build`, overlay E2E 32 passed, `node e2e/render-check.mjs` VERDICT PASS/OFFSCREEN 0

## Phase 147-A 펫 구매/원거리 발사체/보스 재도전 루프 — 완료 (2026-06-18)

- [x] 재현/원인: 신규 시작 후에도 펫이 자동 활성화될 수 있고, 궁수/마법 계열 기본 공격이 근접처럼 보이며, 보스 실패 뒤 보스만 반복되는 구간이 있었음
- [x] 게임 루프 보강: 펫은 처치 수+골드로 구매해야 해금되게 바꾸고, 원거리 기본 공격은 `projectile_arrow`/`projectile_magic` 발사체와 충돌 이펙트를 생성하도록 연결
- [x] 밸런스 보정: 용병 고용 비용을 전 직업에 명시하고, 보스 실패 뒤 일반 웨이브를 다시 돌게 하며, 일반 보스 상자는 0.75 게이지 지급으로 초반 보상 과속을 줄임
- [x] 무료 에셋: Kenney Particle Pack(CC0) 투명 PNG 3종을 발사체/충돌 이펙트로 추가하고 `src/assets/CREDITS.md`에 출처를 기록
- [x] 검증: `pnpm test` 303, `pnpm tsc --noEmit`, `pnpm build`, overlay E2E 32 passed, `node e2e/render-check.mjs` VERDICT PASS, 인앱 `?fresh=1` 펫 0/구매 버튼/`projectile_arrow`/콘솔 오류 0

## Phase 148-A HP 가시화/패널 정렬 정리 — 완료 (2026-06-18)

- [x] 재현/원인: 신규 시작 화면에는 스타터 HP가 없고, 전투 DOM 영웅은 `dom-hp`를 생성하지 않아 캐릭터 HP가 보이지 않았음
- [x] UI 보강: 스타터 카드에 HP/ATK/DEF 수치를 추가하고, 전투 영웅 머리 위 HP 바+숫자, HUD HP/EXP 2단 바, 파티 카드 HP 바를 연결
- [x] 레이어 정리: 패널 폭/그리드/카드 최소 폭을 조정해 용병·장비 카드가 과밀하게 눌리지 않게 하고, 목표 카드가 넓어진 패널과 겹치지 않도록 예약 폭을 수정
- [x] 회귀 방지: 신규 `visible HP`/`party surface` E2E와 기존 `compact overlay`/render-check로 HP 표시, 내부 overflow 0, 패널/목표/도크 overlap 0을 고정
- [x] 검증: `pnpm test` 303, `pnpm tsc --noEmit`, `pnpm build`, overlay E2E 34 passed, `node e2e/render-check.mjs` VERDICT PASS, 인앱 `?fresh=1` HP 57/57/overflow 0/콘솔 오류 0

## Phase 149-A 파밍 목표/장기 방치 밸런스 루프 — 완료 (2026-06-18)

- [x] 재현/원인: 포털/목표칩은 보스 드랍 방향이 약했고, 15분 방치 시 seed 2 마법사가 보스 100킬/113481G/공격력 8109까지 폭증했음
- [x] UI 보강: 포털 카드와 다음 보스 목표에 `파밍 목표`, 추천 직업/장비 타입, `보스 보정 n/m`을 상시 표시
- [x] 목표 보강: 보스 보정이 3 이상 쌓이면 목표칩이 `보스 진행` 대신 장비 목표와 Cube/업적 장기 목표를 노출하도록 회전
- [x] 밸런스 보강: 몬스터 드랍 위협도를 레벨 중심으로 제한하고, 고레벨 처치 골드를 완만하게 낮추며, 보스 전멸 뒤 stageKills를 0으로 돌려 일반 웨이브를 다시 겪게 함
- [x] 회귀 방지: 장기 방치 밸런스, 보스 리트라이, 포털 파밍 안내, 목표칩 겹침/노출 E2E와 render-check idle soak를 추가·갱신
- [x] 검증: `pnpm test` 306, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, overlay E2E 35 passed, `node e2e/render-check.mjs` VERDICT PASS/OFFSCREEN 0, 15분 seed 2 재검증 17701G/공격력 898

## Phase 149-B 구버전 폭주 세이브 자동 정합화 — 완료 (2026-06-18)

- [x] 재현/원인: 인앱 브라우저 루트가 예전 밸런스 폭주 localStorage를 읽어 `Lv419/288714889G`처럼 최신 신규 시작/난이도와 다른 화면을 보여줬음
- [x] 저장 보강: save v38로 올리고, 이전 버전에서 골드/레벨/HP가 비정상 상한을 넘으면 `save.balance-reset-backup`에 보관 후 새 게임 상태를 반환
- [x] 회귀 방지: 정상 구버전 세이브는 유지하고 폭주 구버전 세이브만 fallback 되는 저장 테스트 2개를 추가
- [x] 인앱 확인: `http://127.0.0.1:1420/?phase=149` 새로고침 후 캐릭터 선택 표시, 파티 0, 적 0, 펫 0, 보상 0, 도크/목표 숨김 readback 확인
- [x] 검증: `pnpm exec vitest run tests/save.test.ts` 24, `pnpm test` 308, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, overlay E2E 35 passed, `node e2e/render-check.mjs` VERDICT PASS/OFFSCREEN 0

## Phase 150-A 성기사/전체 런타임 에셋 검수 루프 — 완료 (2026-06-18)

- [x] 재현/원인: 성기사 PNG가 CC0 Puny 사제 변형이라 밝은 주문 실루엣처럼 보였고, 공격 프레임도 캐스터 계열 셀을 사용했음
- [x] 에셋 보강: `scripts/recolor_paladin.py`로 CC0 Puny 전사 시트 기반 은색/금색 갑옷 성기사를 재생성하고 피격 프레임의 순백 실루엣을 제거
- [x] 모션 보강: 성기사 기본 공격을 기사와 같은 근접 검격 프레임으로 바꾸고 DOM에 `data-cls`/`data-motion-sheet` readback을 추가
- [x] 검수 보강: `pnpm audit:assets`와 render-check `assetCoverageAction`을 추가해 캐릭터 10종, 몬스터 시트 6종, 펫 정의 8종의 런타임 연결을 확인
- [x] 검증: `pnpm test` 311, `pnpm sim:determinism`, `pnpm audit:assets` PASS, `pnpm build`, `node e2e/render-check.mjs` VERDICT PASS, 인앱 `paladin`/`puny-paladin`/깨진 이미지 0 readback

## Phase 150-B 인앱 전체 에셋 검수 보드 — 완료 (2026-06-18)

- [x] 결손 확인: 자동 검수는 통과해도 인앱 브라우저에서 캐릭터/몬스터/펫 전체 매핑을 한눈에 확인할 전용 화면이 없었음
- [x] 렌더 보강: `?assetAudit=1` 전용 `Runtime Asset Audit` 보드를 추가해 캐릭터 10종, 몬스터 family 9종, 펫 8종의 실제 CSS background 시트와 모션을 표시
- [x] 매핑 정리: 펫 시각 매핑을 `petVisuals.ts`로 분리하고 `domRenderer`, 감사 스크립트, 회귀 테스트가 같은 기준을 읽도록 통합
- [x] 검증: `pnpm audit:assets`, targeted vitest 34, `pnpm build`, deployment test, `node e2e/render-check.mjs` VERDICT PASS, 인앱 보드 readback hero 10/monster 9/pet 8/missing 0

## Phase 151-A 몬스터 무료 에셋 확장/스켈레톤 전용 시트 — 완료 (2026-06-18)

- [x] 결손 확인: 스켈레톤이 통합 언데드 시트 일부를 잘라 써서 인앱 보드에서 깨져 보일 수 있었고, 몬스터 family도 9종에 머물렀음
- [x] 무료 에셋 보강: OpenGameArt `Animated Monsters` CC0 시트에서 스켈레톤/좀비/마녀 투명 PNG를 추가하고 `CREDITS.md`에 출처를 기록
- [x] 모션 보강: 스켈레톤을 전용 `skeleton` 시트로 교체하고, 좀비/마녀 family와 walk/attack/hit/dead 프레임 매핑을 추가
- [x] 밸런스 보정: 새 family를 기존 보스 로테이션 뒤로 배치해 신규 에셋 추가가 초중반 방치 경제를 흔들지 않도록 정리
- [x] 검증: `pnpm audit:assets`, `pnpm test` 312, `pnpm build`, `node e2e/render-check.mjs` VERDICT PASS, 인앱 `?phase=151&assetAudit=1` hero 10/monster 11/pet 8/missing 0

## Phase 152-A macOS 배포 앱 하단/조작 모드 보강 — 완료 (2026-06-18)

- [x] 결손 확인: 브라우저 724px 검수는 통과했지만, 배포 Tauri 창 기본 높이 260px에서는 동의/캐릭터 선택/패널이 잘리거나 첫 조작이 막힐 수 있었음
- [x] 창 모드 보강: 평소에는 260px 하단 dock을 유지하고, 동의/스타터/패널 조작 중에는 640px 조작 창으로 확장
- [x] 상태 보강: `OverlayMode`를 Rust 상태로 저장해 모니터 전환과 지연 재배치가 현재 조작 모드를 덮어쓰지 않도록 수정
- [x] 회귀 방지: Rust 단위 테스트와 Playwright `deployed interactive height` 테스트를 추가해 640px 배포 조작 높이에서 스타터/패널이 창 안에 들어오는지 고정
- [x] 검증: `cargo test`, `pnpm test` 312, `pnpm build`, overlay E2E 36 passed, `node e2e/render-check.mjs` VERDICT PASS, `pnpm tauri build --bundles app` 앱 번들 생성

## Phase 153-A 몬스터 무료 에셋 추가/스켈레톤 깨짐 보정 — 완료 (2026-06-18)

- [x] 재현/원인: `skeleton_cc0.png`는 32px 한 줄 시트 안에 누운 프레임이 섞여 인앱 asset audit에서 깨지거나 눕는 것처럼 보였음
- [x] 스켈레톤 보정: 스켈레톤 runtime sheet를 작은 `skeleton` strip에서 선명한 32x48 `undead` 스켈레톤 행으로 교체하고 `profile=skeleton`을 유지
- [x] 무료 에셋 확장: OpenGameArt CC0 Eman Quest walk-cycle에서 beetle/cactus/crystal/eyerock/flameeye/frostturtle 6종을 추가하고 출처를 `CREDITS.md`에 기록
- [x] 밸런스 보정: 새 몬스터 체력/공격을 높은 편으로 잡고 처치 골드 계수를 낮춰 seed 2 장기 방치 골드가 21,382G에서 19,524G로 내려가게 조정
- [x] 검증: `pnpm audit:assets` enemySheets 14, `pnpm test` 312, `pnpm tsc --noEmit`, `pnpm sim:determinism`, `pnpm build`, `pnpm e2e` 37 passed, `node e2e/render-check.mjs` VERDICT PASS, 인앱 `?phase=153&assetAudit=1` monster 17/skeleton sheet undead/broken 0

## Phase 154-A macOS 배포 앱 하단 방치형 검증 — 완료 (2026-06-18)

- [x] 결손 확인: `/Applications/tbh-rpg.app`가 6월 14일 복사본이라 최신 하단/몬스터/밸런스 구현과 달랐음
- [x] 배포 갱신: `pnpm app:dock`으로 최신 Tauri app 번들을 만들고 `/Applications/tbh-rpg.app`를 새 번들로 교체
- [x] 검수 보강: `scripts/verify_macos_app_bounds.sh`와 `pnpm app:verify-bounds`를 추가해 실제 실행 앱 창이 주 모니터 하단 260pt인지 자동 확인
- [x] 실제 검증: `/Applications/tbh-rpg.app` 실행 PID 28381, window `x=0 y=857 w=1670 h=260 bottom_gap=0`
- [x] 검증: `cargo test` 3 passed, `pnpm test` 312, `pnpm tsc --noEmit`, `pnpm audit:assets`, `pnpm e2e` 37 passed, `node e2e/render-check.mjs` VERDICT PASS, `pnpm app:verify-bounds` PASS

## Phase 155-A macOS 하단 버튼 직접 클릭 복구 — 완료 (2026-06-18)

- [x] 결손 확인: 배포 앱의 260pt 하단 dock 창이 `set_ignore_cursor_events(true)`로 시작해 파티/장비 같은 dock 버튼 클릭이 OS로 통과됨
- [x] 수정: 하단 dock 창은 기본 클릭 가능 상태로 유지하고, 패널/스타터 조작 중에는 기존처럼 640pt 하단 조작창으로 확장
- [x] 실제 검증: `/Applications/tbh-rpg.app` 최신 빌드 PID 58612에서 파티 클릭 시 window `x=0 y=477 w=1670 h=640`, 파티 패널 캡처 확인
- [x] 직접 클릭 검증: 장비/스킬/룬/큐브/업적/거래/펫/포탈/우편/보관/통계/설정 12개 dock 버튼 OS 클릭 PASS, 각 active pixel `avg=(162, 228, 173)`
- [x] 회귀 검증: `cargo test` 3 passed, `pnpm test` 312, `pnpm tsc --noEmit`, `pnpm audit:assets`, `pnpm app:dock`, `pnpm app:verify-bounds`, `pnpm e2e` 37 passed, `node e2e/render-check.mjs` VERDICT PASS
- [x] 인앱 검증: `http://127.0.0.1:1420/?phase=155&assetAudit=1`에서 dock 버튼 13개, brokenImages 0, stageBottomGap 0, consoleErrors 0

## Phase 156-A macOS 비활성 창 첫 클릭/패널 전체 검증 — 완료 (2026-06-18)

- [x] 결손 확인: 다른 앱이 전면일 때 하단 dock 첫 클릭은 앱 활성화만 하고 `파티` 같은 버튼 핸들러까지 전달되지 않을 수 있었음
- [x] 수정: Tauri NSWindow 배치 시 WebView/contentView 하위 NSView에 `acceptsFirstMouse:` true 런타임 패치를 적용하고 `setIgnoresMouseEvents:false`를 유지
- [x] 실제 검증: `/Applications/tbh-rpg.app` PID 48111에서 Finder 전면 상태로 파티/장비/스킬/룬/큐브/업적/거래/펫/포탈/우편/보관/통계/설정 첫 클릭 13/13 PASS, 각 클릭 후 640pt 열림/재클릭 260pt 닫힘
- [x] 안정성 검증: 새 PID 73143에서 첫 클릭 루프 재실행 13/13 PASS, 30초 유지 후 `APP_DOCK_BOUNDS_PASS pid=73143 x=0 y=857 w=1672 h=260 bottom_gap=0`
- [x] 회귀 검증: `cargo test` 3 passed, `pnpm test` 313, `pnpm exec tsc --noEmit`, `pnpm audit:assets`, `pnpm app:dock`, `pnpm app:verify-bounds`, `pnpm e2e` 37 passed, `node e2e/render-check.mjs` VERDICT PASS
- [x] 인앱 검증: `http://127.0.0.1:1420/?phase=156&assetAudit=1&clickFix=1`에서 dock 버튼 13개, brokenImages 0, stageBottomGap 0, consoleErrors 0

## Phase 157-A 렉/버벅임 최적화 및 공개 릴리스 — 완료 (2026-06-19)

- [x] 재현/원인: `assetAudit=1` 보드와 HUD/피드가 매 프레임 DOM을 재생성했고, 120Hz 화면에서는 rAF마다 시뮬레이션 1틱이 돌아 30fps 기준보다 빠르게 진행됐음
- [x] 루프 보강: fixed timestep accumulator와 30fps render throttle을 적용해 장기 방치 중 시뮬레이션 tick을 약 30/s로 고정
- [x] DOM 최적화: HUD/목표/보상 feed는 내용이 바뀔 때만 갱신하고, asset audit 보드는 6틱 단위로만 다시 그리도록 제한
- [x] 성능 검증: 3.2초 측정 기준 normal DOM mutation 8216→262, audit 11247→386, tickDelta 97, frame over33ms 0
- [x] 배포 검증: `pnpm test` 313, `pnpm exec tsc --noEmit`, `pnpm audit:assets`, `pnpm e2e` 37, `node e2e/render-check.mjs` VERDICT PASS, `cargo test` 3, `pnpm app:dock`, `pnpm app:verify-bounds` bottom_gap 0
- [x] 공개 배포: GitHub main push 완료, `v0.1.1` macOS zip/sha256 공개 릴리스 생성

## Phase 158-A GitHub 공개 README/스크린샷 정리 — 완료 (2026-06-19)

- [x] 결손 확인: 공개 README가 짧아 게임 목적, MacBook 하단 오버레이 동작, 기능 목록, 설치 흐름, 스크린샷이 부족했음
- [x] 문서 보강: `README.md`를 한국어 중심 소개/설치/기능/조작/개발/검증/무료 배포 경계 구조로 확장
- [x] 스크린샷 보강: 개인 정보가 보이는 macOS 데스크톱 캡처는 제외하고 GitHub 표시용 sanitized 브라우저 캡처 4장을 `docs/readme-assets/`에 추가
- [x] GitHub 보강: 저장소 설명과 릴리스 노트를 README와 같은 방향으로 갱신

## 세션 주요 해결 (2026-06-14)

- **모니터 잘림**: tauri set_position이 노치+멀티모니터에서 실제 NSWindow와 어긋남 → objc `NSWindow setFrame`(NSScreen.visibleFrame + 노치 보정)으로 본체/보조 표시. 모니터 전환 ⌘⇧].
- **캐릭터 미표시 근본**: 카메라 x/y 미보정(누적 세이브 pos.x/y가 커져 캐릭터가 stage 밖). `cameraX/cameraY = player.pos` 보정으로 해결. 디버그 오버레이 데이터(`heroTop=284 > stageH=200`)가 결정적.
- **종료/패널 보조 경로**: 하단 dock 직접 클릭 + 전역 단축키(⌘⇧Q 종료/⌘⇧M 패널/⌘⇧P 일시정지) + 상호작용 토글.
- **pageErrors**: 브라우저 Tauri invoke 부재 → `__TAURI_INTERNALS__` 가드.
- **TBH 원작 분석**(Steam 3678970, 동접 36만): 파티3/3Act4tier/Rune Tree/Cube/50몬스터/500아이템.
