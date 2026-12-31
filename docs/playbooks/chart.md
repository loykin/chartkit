# 차트와 공개 API 변경

[문서 색인](../README.md) · [설계 경계](../architecture/overview.md) · [공통 계약](../reference/contracts.md)

## 기존 차트 변경

- 표시 형식은 포매터, 콘텐츠 교체는 렌더 슬롯, 입력에 대한 통지는 이벤트로 처리할 수 있는지 먼저 확인한다.
- 새 속성은 기본값과 생략 시 결과를 정하고, 기존 호출부가 같은 결과를 내는지 테스트한다.
  공개 내보내기나 props의 호환성을 깨는 변경에는 메이저 버전 증가가 필요하다.
- `height`, `isLoading` 등은 공통 타입을 상속하거나 필요한 항목만 `Pick`으로 가져온다.
  추가한 prop이 컴포넌트에서 Canvas와 플러그인까지 전달되고 갱신되는지 확인한다.
- [사용자 속성표](../../README.md#props)와 해당 예제를 갱신한다. 공통 타입이나 동작은
  [계약](../reference/contracts.md), 모듈 책임이 달라지면 [책임표](../architecture/components.md)도 갱신한다.

## 새 차트 추가

1. `src/<name>/types.ts`, `<Name>Chart.tsx`, `index.ts`를 만든다. 복잡한 계산은 독립적으로 테스트할 수 있게 분리한다.
2. [렌더링 흐름](../architecture/rendering.md)을 보고 uPlot, 직접 Canvas, DOM·SVG 중 맞는 방식을 선택한다.
   빈 값, 0, 음수, 동일한 값, 한 항목, 크기 변경을 어떻게 처리할지 정한다.
3. 컴포넌트와 공개 prop 타입을 [src/index.ts](../../src/index.ts)에서 내보낸다.
4. [플레이그라운드](../../playground/src/App.tsx)에 예제, `DemoId`, `NAV` 항목과 화면 전환 경로를 추가한다.
   예제는 패키지의 공개 import를 사용한다.
5. [생명주기 시나리오](../../src/__tests__/chartLifecycle.test.tsx)에 등록하고 차트 고유 동작도 검증한다.
   [테스트 범위](testing.md), [책임표](../architecture/components.md), [README](../../README.md)를 갱신한다.
