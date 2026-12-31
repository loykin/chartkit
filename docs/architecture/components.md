# 컴포넌트별 책임

[문서 색인](../README.md) · [공통 계약](../reference/contracts.md) · [테스트 범위](../playbooks/testing.md)

## 공통 모듈

| 소유자 | 책임 | 영향을 받는 곳 |
| --- | --- | --- |
| [useChart](../../src/core/hooks/useChart.ts) | uPlot 생성·교체·해제, 크기 관찰, 데이터 갱신 | 아래 uPlot 차트 7종 |
| [표시 상태](../../src/core/hooks/useVisibility.ts) | ID가 있는 제어 항목은 부모가 확정하고, ID 없는 항목은 입력 순서로 관리 | 파이와 시계열. [그룹 전파](../../src/time-series/hooks/useVisibilitySync.ts)는 시계열 전용 |
| [시간 선택](../../src/core/hooks/useTimeSelection.ts) | 시간 경계와 최신 선택 콜백을 분리 | 시계열, 캔들스틱 |
| [수치 집계](../../src/core/utils/numberStats.ts) | 유한값의 범위·개수·합계·마지막 값 계산 | 시계열 범례, 히스토그램, Stat |
| [부호별 누적](../../src/core/utils/signedStack.ts) | 같은 축의 양수·음수 기준선 분리 | 범주 막대, 시계열 막대 |
| [축 교차 판정](../../src/core/utils/plotBounds.ts) | 점과 셀이 축 범위에 걸치는지 확인 | 산점도 표시·이벤트, 히트맵 표시 |
| [축 범위](../../src/core/utils/resolveAxisRange.ts) · [축 크기](../../src/core/utils/axisSize.ts) | 자동 범위와 명시 경계 조정, 눈금 문자열 측정 | 해당 함수를 호출하는 축. 원본 데이터 범위 계산은 차트별로 수행 |
| [selectionPlugin](../../src/core/plugins/selectionPlugin.ts) | 드래그 좌표 제한, 축별 범위 변환, 전역 리스너 해제 | 시계열, 캔들스틱 |
| [pointerEventPlugin](../../src/core/plugins/pointerEventPlugin.ts) | 포인터 리스너 등록·해제, 차트별 판정 함수 호출 | 시계열, 막대, 산점도, 히스토그램 |
| [SeriesPlot](../../src/core/components/SeriesPlot.tsx) · [범례 영역](../../src/core/utils/legendLayout.ts) | 막대·산점도 표시 영역과 읽기 전용 범례, 공통 색상 표식·크기 제한 | 시계열과 파이는 자체 토글 상태를 관리 |
| [ChartKitProvider](../../src/core/runtime/ChartKitProvider.tsx) | 트리별 포매터와 툴팁 기본값 병합 | 모든 차트의 포매터와 툴팁 지원 차트 |
| [테마 관찰](../../src/core/utils/themeObserver.ts) | Canvas에 영향을 주는 CSS 변수 변경 감지 | uPlot 차트, 파이, 게이지 |

## uPlot 차트

| 컴포넌트 | 차트가 직접 관리하는 내용 | 관련 코드 |
| --- | --- | --- |
| [TimeSeriesChart](../../src/time-series/TimeSeriesChart.tsx) | 시간 범위, 이중 축, 범례 표시 상태, 고정 툴팁, 오버레이 | [상태 훅](../../src/time-series/hooks) · [Canvas](../../src/time-series/components/ChartCanvas.tsx) |
| [CandlestickChart](../../src/candlestick/CandlestickChart.tsx) | OHLCV 값, 활성 캔들, 가격·거래량 표시 | [Canvas](../../src/candlestick/components/CandlestickCanvas.tsx) |
| [BarChart](../../src/bar/BarChart.tsx) | 범주별 묶음·부호별 누적, 방향, 값 표시 | [구간](../../src/bar/utils/barSegments.ts) · [좌표](../../src/bar/utils/barLayout.ts) · [라벨](../../src/bar/utils/barLabels.ts) |
| [ScatterChart](../../src/scatter/ScatterChart.tsx) | 계열별 좌표와 점 지름, 가장 가까운 점 판정 | [Canvas](../../src/scatter/components/ScatterCanvas.tsx) · [판정](../../src/scatter/utils/datumEvent.ts) |
| [HistogramChart](../../src/histogram/HistogramChart.tsx) | 원시 빈도 계산, 백분율 변환, 구간 이벤트 | [구간 계산](../../src/histogram/hooks/useBins.ts) · [Canvas](../../src/histogram/components/HistogramCanvas.tsx) |
| [HeatmapChart](../../src/heatmap/HeatmapChart.tsx) | 2차원 셀 집계, 축 경계, 밀도별 색 | [집계](../../src/heatmap/utils/binData.ts) · [타일](../../src/heatmap/utils/heatmapPaths.ts) |
| [BoxPlotChart](../../src/boxplot/BoxPlotChart.tsx) | 범주별 사분위수·수염·이상치 표시와 값 범위 | [Canvas](../../src/boxplot/components/BoxPlotCanvas.tsx) |

## 독립 렌더러

| 컴포넌트 | 출력과 상태 소유자 |
| --- | --- |
| [PieChart](../../src/pie/PieChart.tsx) | React가 표시할 원본 인덱스와 합계를 정한다. [PieCanvas](../../src/pie/components/PieCanvas.tsx)가 각도, 포인터 판정, 툴팁 위치를 계산한다. |
| [GaugeChart](../../src/gauge/GaugeChart.tsx) | [GaugeCanvas](../../src/gauge/components/GaugeCanvas.tsx)가 270도 호, 임계값 구간, 크기와 테마 변경을 처리한다. |
| [StatChart](../../src/stat/StatChart.tsx) | DOM 값과 추세, SVG 스파크라인, 부모 높이에 따른 글자 크기를 관리한다. |
| [BarGaugeChart](../../src/bar-gauge/BarGaugeChart.tsx) | 이미 집계된 항목을 DOM에 표시한다. [구간 계산](../../src/bar-gauge/utils.ts)이 0 기준선과 표시 길이를 결정한다. |
