# 공통 동작과 호환성

[문서 색인](../README.md) · [공개 타입](../../src/index.ts) · [사용자용 속성표](../../README.md#props)

## 공통 입력과 상태

- [BaseChartProps](../../src/core/types.ts)의 숫자 `height`는 고정 픽셀 높이이고 `'fill'`은
  높이가 정해진 부모 영역을 사용한다. `yMin`과 `yMax`는 값 범위를 지정한다. 가로 막대에서는 값이 x축에 놓인다.
- `LineStyle`은 `width`, `stroke`, `dash`를 받는다. `AxisConfig`는 축선과 눈금을 각각 설정한다.
  `Threshold`는 `value`와 `color`를 가지며 시계열 선에는 `label`, `width`, `dash`를 추가할 수 있다.
- `ChartStateRenderers`의 `renderError`, `renderLoading`, `renderEmpty`는 런타임 콜백이다.
  오류가 우선하며 로딩 중에는 빈 데이터 안내를 표시하지 않는다. 각 차트는 적용 가능한 슬롯만 제공한다.
  Stat의 `null`은 결측 표시이며 0은 유효한 값이다.
- `ChartKitProvider`는 하위 트리에 포매터와 툴팁 기본값을 제공한다. 가까운 Provider와 개별 차트가
  지정한 항목이 우선한다. [ChartFormatters](../../src/core/runtime/types.ts)의 `value`, `time`,
  `label`, `percentage`에는 차트 종류와 표시 목적이 전달된다.

## 이벤트와 식별자

`ChartDatumEvent`는 원래 입력의 계열 식별자, 데이터 인덱스, x와 y, 클라이언트 좌표를 전달한다.
`BarSeriesConfig`와 `ScatterSeriesConfig`는 `id`가 없으면 계열 인덱스 문자열을 쓴다.
데이터 재정렬 후에도 같은 계열을 추적하려면 고유한 `id`를 제공한다.
이벤트 핸들러, 렌더 함수, 포매터와 동기화 설정은 런타임에서 연결한다.

| 차트 | 보존할 의미 |
| --- | --- |
| 막대 | 양수와 음수는 0에서 각 방향으로 쌓는다. 이벤트와 `showValues`는 원래 조각 값이다. 묶음은 끝 바깥, 누적은 조각 안에 표시하며 공간이 부족하면 생략한다. |
| 산점도 | `pointSize`는 CSS 픽셀 단위 지름이다. `xs[i]`와 `ys[i]`가 한 점이다. |
| 막대·산점도 | `LegendPosition`을 쓰는 읽기 전용 범례의 기본값은 `'none'`이다. 막대의 `showValues` 기본값은 `false`다. |
| 히스토그램 | `normalize`를 켜면 화면과 이벤트의 y값은 유한한 표본 대비 백분율이고 x값은 구간 왼쪽 경계다. |
| 히트맵 | `binHeatmap`은 x 열 안에서 y가 변하는 순서로 셀을 반환한다. 한 행이나 한 열에서도 입력한 셀 크기를 사용한다. |
| 파이 | `hiddenSliceIds`와 `onHiddenSliceIdsChange`는 ID 기준이다. 표시된 양의 유한값만 합산한다. 이벤트의 `sliceIndex`는 숨김 처리 전 입력 순서다. |
| 막대 게이지 | `BarGaugeItem`은 고유 ID와 이미 집계한 값, 라벨, 선택적 범위·색·임계값을 가진다. 표시 길이를 제한해도 클릭에는 원본 항목을 전달한다. |

## 시간축과 툴팁

- `AlignedData`는 `[timestamps, series1, series2, ...]`이며 배열 길이가 같다. 시간은 Unix 초다.
  `SeriesConfig`의 `label`과 `color`는 표시용이고 `id`가 있으면 그 값이 계열을 식별한다.
  `barStack`은 막대만 축별·부호별로 누적한다. 선·면·점의 원본 값과 이벤트 식별자를 유지한다.
  `spanGaps=true`는 결측 구간을 연결하고 숫자는 연결할 수 있는 최대 초 간격이다.
- `hiddenSeriesIds`와 `onHiddenSeriesIdsChange`로 표시 상태를 제어한다. ID가 없는 계열은 내부 인덱스로 관리한다.
  표 범례의 `legendColumns`는 `LegendColumn` 통계인 `min`, `max`, `avg`, `last`, `total`을 선택한다.
- `TimeSeriesSyncConfig`의 `id`로 명시한 그룹만 커서를 공유한다. `series`로 계열 동기화를 설정한다.
  `TimeSeriesMarker`와 `TimeSeriesRegion`은 상태를 저장하지 않는다. 호버가 끝나면 각 콜백에 `null`을 전달한다.
- `TooltipPolicy`는 전체 또는 가장 가까운 표시 항목을 선택하고 `maxItems`를 적용한다.
  사용자 선택 함수에는 `nearestItem`을 전달한다. `pinnable`로 고정한 툴팁은 `TooltipPayload.unpin`으로 해제한다.
  사용자 콘텐츠는 `ChartTooltip`에 넣고 포인터 입력이 필요하면 `interactive`를 사용한다.
- `CandlestickDataPoint`는 `time`, `open`, `high`, `low`, `close`와 선택적인 `volume`을 가진다.
  거래량 0도 유효하다. `showXAxis`로 함께 배치한 패널의 중복 시간축을 숨길 수 있다.
- 시계열과 캔들스틱은 선택한 축의 드래그 범위를 오름차순으로 전달한다. `none`은 선택을 비활성화한다.
  [선택 회귀 사례](../failures/interaction.md#i01)에서 축별 경계 조건을 확인한다.
