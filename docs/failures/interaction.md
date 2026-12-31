# 상호작용 실패 이력

[증상 색인](README.md) · [이벤트 계약](../reference/contracts.md) · [테스트 실행](../playbooks/testing.md#checks)

<a id="i01"></a>
## I01. 드래그하지 않은 축에 길이가 0인 범위가 전달됐다

- **재현** 시계열이나 캔들스틱에서 `selectionMode="x"`로 설정한다. x 좌표를 유지하고 세로로만 드래그하면 시작과 끝이 같은 시간 범위로 콜백이 호출됐다.
- **원인** [selectionPlugin](../../src/core/plugins/selectionPlugin.ts)이 선택 모드와 관계없이 두 방향의 이동량이 모두 작을 때만 드래그를 무시했다. 영역 밖의 이동도 그대로 계산했다.
- **수정** 플롯 경계로 제한한 뒤 선택한 축마다 최소 4 CSS 픽셀의 움직임을 요구한다. `xy`에서는 두 축 모두 조건을 만족해야 한다.
- **회귀 테스트** [sorts and clamps a reversed drag](../../src/__tests__/plotUpdates.test.tsx#L71)는 두 차트에서 세로 이동 무시, 역방향 범위 정렬, 경계 제한, 드래그 중 언마운트를 검증한다. [only emits valid ranges](../../src/__tests__/plotUpdates.test.tsx#L120)는 `none`, `y`, `xy`를 검증한다.

<a id="i02"></a>
## I02. 파이 조각 하나가 원 전체를 차지하면 포인터가 맞지 않았다

- **재현** 값이 25, 75인 두 조각 중 첫 조각을 숨긴다. 남은 조각 위에서 호버와 클릭을 해도 이벤트가 누락됐다.
- **원인과 수정** [PieCanvas의 hitTest](../../src/pie/components/PieCanvas.tsx)가 시작각과 끝각을 모두 한 바퀴 안으로 환산하면서 360도 구간을 0도로 만들었다. 이제 포인터 각도만 그리기 기준에 맞추고 조각 양 끝은 그대로 비교한다.
- **회귀 테스트** [hits a full circle](../../src/__tests__/panelInteractions.test.tsx#L16). 남은 조각의 원본 인덱스 1과 비율 100%가 전달되고 도넛 중앙을 클릭해도 추가 이벤트가 없어야 한다.

<a id="i03"></a>
## I03. 마우스를 먼저 움직이지 않으면 파이 클릭이 누락됐다

- **재현** 이동 이벤트 없이 바로 조각을 클릭한다. 호버 이력이 없으면 클릭이 무시됐다.
- **원인과 수정** [PieCanvas](../../src/pie/components/PieCanvas.tsx)가 이전 호버 인덱스를 클릭 대상으로 사용했다. 이동과 클릭 모두 현재 이벤트 좌표를 `locate`에 전달하고 `sliceEvent`에서 원본 인덱스와 비율을 조합한다.
- **회귀 테스트** [uses click coordinates](../../src/__tests__/panelInteractions.test.tsx#L31). 선행 이동 없이 클릭한 조각의 ID와 비율이 한 번만 전달돼야 한다.

<a id="i04"></a>
## I04. 호버한 조각을 숨기면 이전 툴팁이 사라진 항목을 읽었다

- **재현** 두 번째 조각에 툴팁이 표시된 상태로 해당 범례를 클릭해 숨긴다. 사용자 툴팁이 이미 사라진 조각의 라벨을 읽다가 예외가 발생했다.
- **원인과 수정** [PieChart](../../src/pie/PieChart.tsx)가 새 표시 목록을 전달한 뒤 [PieCanvas](../../src/pie/components/PieCanvas.tsx)의 초기화 효과가 실행되기 전까지 이전 인덱스가 남았다. 툴팁에 원본 인덱스와 ID로 만든 목록 식별값을 보관하고 현재 목록과 일치할 때만 내용을 읽는다.
- **회귀 테스트** [clears a hovered tooltip](../../src/__tests__/panelInteractions.test.tsx#L38)는 툴팁 제거와 `null` 알림을 확인한다. [recalculates visible percentages](../../src/__tests__/panelInteractions.test.tsx#L49)는 재정렬 후 표시 상태와 비율을 확인한다.
