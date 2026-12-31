# 테스트 선택과 실행

[문서 색인](../README.md) · [회귀 사례](../failures/README.md) · [변경 리뷰](review.md)

## 변경별 검증 범위

공통 모듈을 변경할 때는 [책임표](../architecture/components.md)와 코드 검색으로 사용처를 확인한다.
예를 들어 `rg 'useChart\(' src`로 실제 호출부를 찾고, 아래 표의 테스트가 각 경로를 실행하는지 확인한다.

| 변경 | 검증할 전환 | 시작할 테스트 |
| --- | --- | --- |
| 공통 계산과 표시 상태 | 혼합 계열과 이중 축, 부모의 변경 보류, 그룹 간 격리, 대량 데이터, 구간 경계 | [chartContracts](../../src/__tests__/chartContracts.test.tsx) |
| 공통 상태·슬롯 | 로딩 → 정상 → 오류 → 빈 상태(지원 시) → 복구 → 해제. StrictMode에서 관찰자가 남지 않아야 한다. | [chartLifecycle](../../src/__tests__/chartLifecycle.test.tsx), 전체 11종 |
| `useChart` | 연속 resize, `fill` → 고정, 재생성 후 Canvas 수와 높이 | [chartLifecycle](../../src/__tests__/chartLifecycle.test.tsx), uPlot 7종 |
| 시간축·선택 | 반대 축 이동, 역방향·경계 밖 드래그, 해제 중단, 캔들 교체, 시계열 재정렬 | [plotUpdates](../../src/__tests__/plotUpdates.test.tsx), 시계열·캔들스틱 |
| 축·구간 계산 | 동일값·이상치, 한 행·열, 범위 지정과 해제, 원본 빈도 ↔ 백분율 | [plotUpdates](../../src/__tests__/plotUpdates.test.tsx), 박스 플롯·히트맵·히스토그램 |
| 막대 좌표·범례 | 묶음·누적, 양수·음수·결측, 가로·세로, 표시 옵션 변경, 클릭과 호버 | [barSegments](../../src/bar/utils/barSegments.test.ts), [barLabels](../../src/bar/utils/barLabels.test.ts), [chartRendering](../../src/__tests__/chartRendering.test.tsx) |
| 산점도·시계열·막대 범례 | 위치 변경과 제거, 포인터 대상 유지, 목록·표 토글, 계열 표시 상태 | [chartRendering](../../src/__tests__/chartRendering.test.tsx) |
| 파이·게이지·Stat·막대 게이지 | 단일 조각, 숨김·재정렬, 크기 0과 복구, 임계값, 추세, 원본 항목 클릭 | [panelInteractions](../../src/__tests__/panelInteractions.test.tsx) |
| Provider·테마·툴팁 | 중첩 기본값, 형제 차트 격리, 로컬 우선순위, 테마 토큰 변경, 고정과 해제 | [runtimeDefaults](../../src/__tests__/runtimeDefaults.test.tsx), [panelInteractions](../../src/__tests__/panelInteractions.test.tsx), [chartRendering](../../src/__tests__/chartRendering.test.tsx) |

## 테스트 작성

- 수치 계산은 유틸리티 옆에서 검증한다. 입력 배열의 순서, 0, 결측, 경계 포함 여부를 확인한다.
- 상태 전환은 같은 React 루트에 다시 렌더링한다. 처음부터 새로 마운트하면 이전 상태가 남는 버그를 놓친다.
- [chartHarness](../../src/__tests__/chartHarness.ts)는 jsdom에서 실제 React와 uPlot을 사용한다.
  모듈은 전역 환경 준비 후 `modules`에서 읽는다. `render`로 갱신하고 `settle`로 예약 프레임을 기다린다.
  `latest()`로 축과 인스턴스를, `observers`로 관찰 대상과 정리를 검증한다.
- Canvas와 `Path2D`는 호출을 기록한다. 글꼴별 실제 너비, 픽셀 잘림, CSS 배치는 브라우저에서 별도로 본다.
  클릭은 필요한 경우 `mousemove → mousedown → mouseup → click` 순서로 보낸다. 터치와 같이 선행 이동이 없는 경우도 분리한다.

<a id="checks"></a>
## 완료 검사

저장소 루트에서 실행한다. 첫 명령은 특정 실패를 좁혀 보는 예다.

```bash
pnpm exec vitest run src/__tests__/chartLifecycle.test.tsx -t 'coalesces resizes'
pnpm type-check
pnpm lint
pnpm test
pnpm build
```

플레이그라운드나 공개 타입에 영향이 있으면 `pnpm --dir playground exec tsc --noEmit`과
`pnpm --dir playground run build`도 실행한다. `pnpm build:js`와 `pnpm build:css`는 부분 빌드다.

커버리지는 `pnpm test:coverage --coverage.reporter=text-summary`로 확인한다.
[설정](../../vitest.config.ts)은 `.ts`와 `.tsx`를 집계한다. 테스트 코드, 테스트 보조 폴더, `index.ts`는 제외한다.
비율을 비교하기 전에 집계 대상이 같은지 확인한다.

## 브라우저 확인

`pnpm dev`로 [플레이그라운드](../../playground/src/App.tsx)를 연다. 시각 변경에는 재현 가능한 예제를 유지한다.

- **Stat / Gauge / Bar**에서 변화량 데이터, 방향, 누적, 값 표시를 전환하고 음수 막대의 클릭 결과를 확인한다.
- **Pie / Donut**에서 하나만 남기고 호버한다. 원래 값과 표시 비율 100%를 구분한다.
- **시간축**에서 포인터를 고정한 채 같은 시각의 값만 교체한다. 일반 호버와 고정 툴팁의 값, 드래그로 확대한 범위, 해당 시각 제거 후 해제를 각각 확인한다.
- **Histogram**에서 구간 수와 백분율을 바꾸고, 짧은 막대의 오른쪽 절반을 클릭해 Last bin을 확인한다.
- **Heatmap**에서 x와 y 셀 크기를 바꾼 뒤 범위 끝의 셀과 눈금을 확인한다.
- **height="fill"**에서 부모 크기를 바꾸고 **States**에서 로딩·오류·빈 상태를 확인한다.
