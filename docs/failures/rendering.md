# 렌더링 실패 이력

[증상 색인](README.md) · [렌더링 흐름](../architecture/rendering.md) · [테스트 실행](../playbooks/testing.md#checks)

아래 테스트 링크의 영문 문구는 Vitest의 `-t` 필터로 쓸 수 있다.

<a id="r01"></a>
## R01. 고정 높이가 이전 부모 높이로 덮였다

- **재현** `height="fill"`에서 부모 크기를 연속 변경해 높이가 250px이 된 뒤 `height={180}`으로 전환했다. 새 차트도 250px로 남았다.
- **원인과 수정** [useChart](../../src/core/hooks/useChart.ts)가 즉시 재생성할 때 직전 관찰 높이를 무조건 적용했다. 이제 `fillParent`일 때만 관찰 높이를 적용한다. 너비 캐시는 계속 사용한다.
- **회귀 테스트** [coalesces resizes](../../src/__tests__/chartLifecycle.test.tsx#L83). 시계열, 캔들스틱, 막대, 산점도, 박스 플롯, 히트맵, 히스토그램에서 마지막 크기, 이전 관찰자 해제, 고정 높이, Canvas 한 개를 확인한다.

<a id="r02"></a>
## R02. 빈 산점도 로딩 중 초기화 예외가 발생했다

- **재현** `series={[]}`와 `isLoading`을 함께 넘기면 uPlot이 없는 계열의 `facets`를 읽었다.
- **원인과 수정** [ScatterChart](../../src/scatter/ScatterChart.tsx)가 로딩 중 빈 입력을 Canvas로 보냈다. 데이터가 없으면 높이를 유지한 채 로더 또는 빈 상태만 표시한다.
- **회귀 테스트** [recovers from loading and errors](../../src/__tests__/chartLifecycle.test.tsx#L46)의 `scatter` 사례. 로딩 뒤 데이터가 도착하면 플롯이 하나만 생성돼야 한다.

<a id="r03"></a>
## R03. Stat의 오류 화면 전환 후 이전 요소가 남았다

- **재현** `height="fill"`인 Stat을 정상 → 오류 → 정상으로 바꾸면 오류 중에도 제거된 DOM 요소를 관찰했다.
- **원인과 수정** [StatChart](../../src/stat/StatChart.tsx)의 효과가 높이 모드에만 의존했다. 오류 상태도 의존성에 포함해 오류 중에는 관찰을 중단하고 복구 시 새 요소를 관찰한다.
- **회귀 테스트** [recovers from loading and errors](../../src/__tests__/chartLifecycle.test.tsx#L46)의 `stat` 사례. 오류와 언마운트 시 관찰 대상이 없어야 하며 복구 후에는 현재 DOM만 관찰한다.

<a id="r04"></a>
## R04. 히트맵 한 행·열에서 타일이 사라졌다

- **재현** 한 셀 또는 x나 y가 모두 같은 데이터를 사용하면 타일의 길이가 0이 되거나 축 눈금 계산 중 예외가 발생했다.
- **원인과 수정** [타일 계산](../../src/heatmap/utils/heatmapPaths.ts)이 이웃 셀의 좌표 차이로 크기를 추정했다. [HeatmapCanvas](../../src/heatmap/components/HeatmapCanvas.tsx)가 입력한 `xBinSize`와 `yBinSize`를 전달하고 축을 셀 경계까지 확장한다.
- **회귀 테스트** [draws finite nonempty heatmap tiles](../../src/__tests__/plotUpdates.test.tsx#L27). 단일 셀, 한 행, 한 열, 희소 격자에서 비어 있지 않은 타일의 수와 유한한 좌표, 0이 아닌 폭과 높이를 검사한다.

<a id="r05"></a>
## R05. 히트맵의 지정 범위가 무시됐다

- **재현** `yMin={-20}`, `yMax={20}`을 넘겨도 자동 범위를 사용했다.
- **원인과 수정** [HeatmapChart](../../src/heatmap/HeatmapChart.tsx)에서 경계를 전달하지 않았다. [축 설정](../../src/heatmap/components/HeatmapCanvas.tsx)에서 셀 경계와 명시한 값을 `resolveAxisBounds`로 조합한다.
- **회귀 테스트** [respects heatmap value bounds](../../src/__tests__/plotUpdates.test.tsx#L110). 명시 범위를 제거하고 y 셀 크기를 10으로 바꾸면 중심 0과 10의 자동 경계가 `[-5, 15]`로 돌아와야 한다.

<a id="r06"></a>
## R06. 박스 플롯의 동일값이 축 경계에 붙었다

- **재현** 모든 통계값이 5인 상자에서 이상치를 제거하면 자동 범위에 여백이 사라졌다.
- **원인과 수정** [BoxPlotCanvas](../../src/boxplot/components/BoxPlotCanvas.tsx)가 값 차이의 8%만큼 여백을 두므로 차이가 0이면 범위가 퇴화했다. 동일값일 때 공통 `resolveAxisRange`를 사용한다.
- **회귀 테스트** [keeps constant boxes visible](../../src/__tests__/plotUpdates.test.tsx#L9). 이상치 포함 여부를 전환하고 5가 축 내부의 유한한 좌표로 변환되는지 확인한다.

<a id="r07"></a>
## R07. 히스토그램의 단위만 바꾸면 이전 눈금이 남았다

- **재현** 같은 `values`와 `bins`를 유지하고 `xUnit`을 `ms`에서 `seconds`로 바꿨다.
- **원인과 수정** [HistogramCanvas](../../src/histogram/components/HistogramCanvas.tsx)는 ref만 갱신했고 데이터 교체가 없으면 다시 그리지 않았다. 단위와 정규화 변경도 다시 그리기 조건에 포함했다.
- **회귀 테스트** [redraws histogram axis units](../../src/__tests__/plotUpdates.test.tsx#L56)와 [updates histogram data](../../src/__tests__/plotUpdates.test.tsx#L40). 같은 인스턴스에서 새 눈금과 갱신된 구간 이벤트를 확인한다.

<a id="r08"></a>
## R08. 게이지에 유효하지 않은 각도나 반지름이 전달됐다

- **재현** 최소·최대가 모두 5이면 각도 계산에 0으로 나누는 식이 생겼다. 컨테이너 너비가 0이면 여백을 뺀 반지름이 음수가 됐다.
- **원인과 수정** [GaugeCanvas](../../src/gauge/components/GaugeCanvas.tsx)는 양의 범위와 충분한 크기를 전제했다. 범위가 양수가 아니면 시작 각도를 쓰고 반지름이 0 이하면 그리기를 건너뛴다.
- **회귀 테스트** [constant gauge range](../../src/__tests__/panelInteractions.test.tsx#L116)와 [collapsed container](../../src/__tests__/panelInteractions.test.tsx#L123). 각도가 유한하고 컨테이너가 다시 커졌을 때 그리기가 재개돼야 한다.

<a id="r09"></a>
## R09. 긴 가로 막대 라벨의 여백이 적용되지 않았다

- **재현** 양수·음수 끝에 긴 문자열을 표시하고 너비를 줄이면 라벨을 넣을 공간이 부족했다.
- **원인과 수정** 고정 배열로 지정한 x 범위가 측정 후 `setScale` 결과를 덮었다. [BarCanvas](../../src/bar/components/BarCanvas.tsx)는 묶음 라벨이 켜진 경우 조절 가능한 값 축을 사용한다. [여백 계산](../../src/bar/utils/barLabels.ts)은 원래 범위에서 출발해 명시한 경계를 보존한다.
- **회귀 테스트** [reserves room for formatted ends](../../src/__tests__/chartRendering.test.tsx#L397). 너비를 400 → 380 → 400으로 바꿔도 양끝 여백이 유지되고 처음 범위로 돌아와야 한다.

<a id="r10"></a>
## R10. 막대 포매터 교체가 차트 재생성을 유발했다

- **재현** `showValues`를 켜고 데이터는 그대로 둔 채 값 포매터만 바꾸면 새 uPlot 인스턴스가 생겼다.
- **원인과 수정** 포매터가 옵션 생성 함수의 의존성이었다. [BarCanvas](../../src/bar/components/BarCanvas.tsx)는 최신 포매터를 ref에서 읽고 [플러그인](../../src/bar/utils/barPlugin.ts)은 포매터 변경 시 측정값을 갱신한다.
- **회귀 테스트** [draws original segment values](../../src/__tests__/chartRendering.test.tsx#L379). 가로·세로와 묶음·누적 네 조합에서 인스턴스를 유지하고 원래 값을 새 형식으로 그린다.

<a id="r11"></a>
## R11. 산점도 양 끝 점이 잘렸다

- **재현** 점 중심이 x축 경계에 놓여 반원이 잘렸고 지름을 반지름으로 설명했다.
- **원인과 수정** [ScatterCanvas](../../src/scatter/components/ScatterCanvas.tsx)가 x축에 공통 범위 계산을 적용하지 않았다. 두 축에 여백을 두고 [타입 설명](../../src/scatter/types.ts)을 실제 지름 기준으로 맞췄다.
- **회귀 테스트** [outermost scatter points](../../src/__tests__/chartRendering.test.tsx#L47)는 점 하나와 동일 좌표를 포함해 양축 여백을 검사한다. 큰 점이 잘리지 않는지는 실제 화면에서 확인한다.

<a id="r12"></a>
## R12. 음수 막대가 축에 닿거나 누적 조각이 겹쳤다

- **재현** 양수와 음수가 섞인 경우 한쪽 여백이 없거나 합계에서 서로 상쇄됐다.
- **원인과 수정** [막대 구간](../../src/bar/utils/barSegments.ts)을 부호별로 분리하고 축, 그리기, 포인터가 공유하도록 했다. [결정 0001](../decisions/0001-bar-geometry.md)에 대안을 기록했다.
- **회귀 테스트** [longest bar on each side](../../src/__tests__/chartRendering.test.tsx#L59), [mixed-sign stack](../../src/__tests__/chartRendering.test.tsx#L78), [hits the stacked bar](../../src/bar/utils/barSegments.test.ts#L27). 양 끝 범위와 원래 조각의 값 및 ID를 함께 확인한다.

<a id="r13"></a>
## R13. 긴 배열을 넘기면 렌더링 중 RangeError

25만 개 표본을 함수 인수로 펼치면서 호출 한도에 도달했다. 범례를 숨겨도 통계는 계산된다.
[공통 집계](../../src/core/utils/numberStats.ts)는 한 번 순회하고 [캔들 거래량](../../src/candlestick/utils/candlestickPlugin.ts)은 보이는 구간의 최댓값만 순회한다.
재현은 [large series](../../src/__tests__/chartContracts.test.tsx#L66), [large histogram](../../src/__tests__/chartContracts.test.tsx#L61), [large stat](../../src/__tests__/chartContracts.test.tsx#L146)에서 확인한다.

<a id="r14"></a>
## R14. 혼합 시계열에서 선 값이 막대에 더해짐

막대 3과 선 20에 누적을 켜면 선이 23으로 표시됐다. 모든 열을 역순으로 더하고 포인터도 모든 열을 막대로 취급했다.
[배치](../../src/time-series/utils/stackSeries.ts)가 계열 순서와 축을 결정하고 [부호별 누적](../../src/core/utils/signedStack.ts)은 막대에만 적용한다.
[mixed bar stack](../../src/__tests__/chartContracts.test.tsx#L11)과 [isolates bar stacks by axis](../../src/__tests__/chartContracts.test.tsx#L226)에서 값과 이벤트를 확인한다.

<a id="r15"></a>
## R15. 결측 막대 게이지가 음수로 표시됨

범위가 -100부터 100일 때 결측을 왼쪽 끝으로 처리해 길이 50%인 막대가 생겼다.
[구간 계산](../../src/bar-gauge/utils.ts)에서 시작과 끝을 모두 0 기준선에 두고 백분율도 결측으로 표시한다.
[missing bar gauge](../../src/__tests__/chartContracts.test.tsx#L7)로 확인한다.

<a id="r16"></a>
## R16. 시간 데이터 갱신 시 확대가 풀리거나 이전 호버가 새 값으로 이동

데이터와 선택 콜백이 옵션 생성 함수의 의존성이어서 인스턴스가 교체됐다. 인스턴스를 유지하자 기존 픽셀 좌표가 새 시각을 선택했다.
[시간 선택](../../src/core/hooks/useTimeSelection.ts)은 경계 값과 콜백을 분리한다. [갱신 경로](../../src/core/hooks/useChart.ts)는 자동 축과 고정·확대 축을 구분한다.
이전 위치를 무조건 초기화하면 자동 갱신마다 툴팁이 사라졌다. 확대 시에는 커서 갱신을 생략해 캔들 종가가 이전 값으로 남았다.
[시각 조회](../../src/core/utils/timeCursor.ts)로 기존 시각이 사라진 경우에만 호버를 해제한다.
범위 복원과 커서 갱신을 묶고 [캔들스틱](../../src/candlestick/CandlestickChart.tsx)은 현재 데이터에서 표시 값을 읽는다.
[refreshes stationary](../../src/__tests__/chartContracts.test.tsx#L243)로 두 차트의 자동 범위와 확대 범위를 각각 검사한다.
[preserves an internally set x range](../../src/__tests__/chartContracts.test.tsx#L77), [automatic time bounds](../../src/__tests__/chartContracts.test.tsx#L204), [retains time plots](../../src/__tests__/chartContracts.test.tsx#L214), [discards a stale candle](../../src/__tests__/plotUpdates.test.tsx#L141)로 확인한다.
