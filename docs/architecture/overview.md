# 구조와 경계

[문서 색인](../README.md) · [책임표](components.md) · [렌더링](rendering.md)

ChartKit은 입력 데이터를 화면 좌표와 사용자 상호작용으로 변환한다. 어떤 데이터를 조회할지,
어떤 단위를 쓸지, 선택 결과를 어디에 저장할지는 사용하는 앱이 결정한다.

## 변경 위치를 고르는 기준

1. 데이터 조회, 접근 권한, 주석 저장, 특정 화면의 업무 규칙은 앱에서 처리한다.
2. 차트 종류에 따라 의미가 달라지는 계산은 해당 차트 폴더에서 관리한다.
   예를 들어 묶음과 누적 막대의 시작점·끝점은 [막대 구간 계산](../../src/bar/utils/barSegments.ts)이 정한다.
3. 여러 차트에서 같은 의미로 쓰는 크기 관리, 스타일 해석, 포매터 기본값, 좌표 선택은
   [core](../../src/core/index.ts)에 둔다. 공통 모듈은 특정 차트의 입력 구조에 의존하지 않는다.
4. 새 옵션을 만들기 전에 기존 포매터, 렌더 슬롯, 이벤트로 해결할 수 있는지 확인한다.
   축 여백처럼 실제 도형 크기를 알아야 하는 계산은 차트가 맡는다.

## 패키지 경계

| 경로 | 역할 |
| --- | --- |
| [src/index.ts](../../src/index.ts) | 소비자에게 공개하는 컴포넌트, 타입, 유틸리티 |
| [src/styles/index.css](../../src/styles/index.css) | uPlot 기반 스타일과 테마 변수 |
| [package.json](../../package.json) · [tsup 설정](../../tsup.config.ts) | ESM, CJS, 선언 파일, 스타일 배포 경로 |
| [playground](../../playground/src/App.tsx) | Vite에서 실제 차트를 조작하는 예제와 시각 검증 |
| [테스트](../../src/__tests__) | 차트 간 공통 계약과 통합 동작. 단위 테스트는 구현 옆에도 둔다. |

소비자 import 경로는 `@loykin/chartkit`과 `@loykin/chartkit/styles`다.
`src/core/index.ts`는 내부 진입점이다. 빌드가 생성한 `dist/`를 직접 수정하지 않는다.
Tailwind는 플레이그라운드에서만 사용한다.
