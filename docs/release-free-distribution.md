# 무료 배포 릴리스 경계

무료 배포 빌드는 앱 실행에 필요한 번들 산출물만 포함한다.
런타임 이미지 기준은 `src/render/assets.ts`와 `src/assets/bg/generated/backdrops/`이다.

## 배포 포함

- `src/render/assets.ts`에서 직접 import 되는 캐릭터, 몬스터, 효과 PNG.
- `src/render/audioAssets.ts`에서 직접 import 되는 WAV 런타임 파일.
- `src/assets/bg/generated/backdrops/*.png`의 Image2 생성 배경 10종.
- `src/assets/CREDITS.md`에 파일명이 기록된 런타임 자산.
- `src-tauri/icons/`의 프로젝트 전용 앱 아이콘 세트.

## 배포 제외

- `src/assets/icons/`
- `src/assets/monsters/`
- `src/assets/bg/floor_*.png`
- `src/assets/bg/image2_raw/`
- `src/assets/bg/image2_long_raw/`
- `src/assets/bg/generated/chroma/`
- `src/assets/bg/generated/grounds/`
- `src/assets/bg/themes/`
- `src/assets/effects/oga_explosion_16/`
- `src/assets/effects/slash_pixel_sheet.png`
- `src/assets/tauri.svg`, `src/assets/typescript.svg`, `src/assets/vite.svg`

## 릴리스 규칙

- 무료 바이너리 배포는 Vite/Tauri 번들에 포함되는 파일만 사용한다.
- 소스 저장소를 공개 배포할 때는 위 제외 폴더를 `.gitignore`로 제외하거나 별도 출처 문서를 추가한다.
- 새 이미지나 WAV 파일이 런타임 import에 추가되면 `src/assets/CREDITS.md`에 파일명을 먼저 기록한다.
- `package.json`은 무료 배포 메타만 표시하며, 소스 코드 오픈소스 라이선스 부여는 별도 `LICENSE` 추가 전까지 하지 않는다.
