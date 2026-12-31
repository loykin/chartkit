# 렌더링과 생명주기

[컴포넌트별 책임](components.md) · [렌더링 실패 이력](../failures/rendering.md)

## uPlot 인스턴스

차트 컴포넌트가 상태와 입력을 확인하고, 차트별 Canvas 컴포넌트가 데이터와 옵션을 만든다.
[useChart](../../src/core/hooks/useChart.ts)가 DOM 컨테이너와 uPlot 인스턴스의 수명을 연결한다.

| 변화 | 처리 | 유의점 |
| --- | --- | --- |
| 첫 마운트 | `ResizeObserver`가 0보다 큰 너비를 보고하면 다음 프레임에 생성 | 같은 프레임의 크기 알림은 마지막 값을 사용한다. |
| 부모 크기 변경 | 기존 인스턴스에 `setSize` 호출 | 부모 높이는 `fillParent`일 때만 읽는다. 고정 높이는 옵션이 결정한다. |
| 데이터 교체 | 인스턴스가 유지되면 `setData` 호출 | `preserveXRange`가 켜지고 양쪽 경계가 있으면 배치 안에서 x 범위를 복원한다. |
| 옵션 생성 함수·테마·높이 모드 변경 | 기존 인스턴스를 제거하고 알고 있는 크기로 즉시 생성 | 직전 `fill` 높이가 새 고정 높이를 덮지 않도록 한다. |
| 언마운트 | 관찰 중지, 예약 프레임 취소, `destroy` 호출, 참조 해제 | 플러그인이 등록한 전역 이벤트와 예약 작업도 정리한다. |

포매터나 이벤트 콜백 교체만으로 인스턴스를 다시 만들 필요가 없는 경우 최신 값을 ref로 읽는다.
화면 출력이 달라지면 다시 그리기도 요청한다. [히스토그램 단위 변경](../failures/rendering.md#r07)과
[막대 포매터 변경](../failures/rendering.md#r10)은 이 두 조건을 따로 검증한다.

## 좌표와 축

- 포인터는 `clientX/Y`에서 `chart.over.getBoundingClientRect()`의 원점을 뺀 CSS 픽셀로 판정한다.
  [선택 플러그인](../../src/core/plugins/selectionPlugin.ts)은 `bbox`를 기기 픽셀 비율로 나눠 경계를 정한다.
- Canvas 도형은 `u.valToPos(value, axis, true)`로 기기 픽셀 좌표를 얻는다.
  [막대 배치](../../src/bar/utils/barLayout.ts)는 같은 구간을 두 좌표계에 투영한다.
- 막대는 구간의 양 끝, 박스 플롯은 수염과 이상치, 히트맵은 셀 중심에서 절반 크기만큼 확장한 경계가 필요하다.
  [축 유틸리티](../../src/core/utils/resolveAxisRange.ts)에 전달할 범위는 차트가 결정한다.
- [막대 플러그인](../../src/bar/utils/barPlugin.ts)은 글자 크기와 사용 가능한 길이가 달라졌을 때만
  여백을 재계산한다. uPlot이 크기 변경을 마친 뒤에도 측정값과 인스턴스가 유효할 때 축을 조정한다.

## Canvas와 DOM

파이와 게이지는 자체 Canvas와 `ResizeObserver`를 쓴다. 파이의 그리기와 포인터 판정은
같은 각도 구간과 내부 반지름을 사용한다. 게이지의 반지름이 0 이하면 그리기를 건너뛴다.
Stat은 `fill`에서만 높이를 관찰하고 BarGauge는 CSS로 배치한다.

[스타일](../../src/styles/index.css)의 `--chartkit-*` 변수는 `--background`, `--border`,
`--muted-foreground`, `--destructive` 등의 사용자 테마 값을 기본으로 사용한다.
Canvas에 새 색상 변수를 사용하면 [테마 관찰 목록](../../src/core/utils/themeObserver.ts)과
[렌더링 테스트](../../src/__tests__/chartRendering.test.tsx)의 `theme changes`도 확인한다.
