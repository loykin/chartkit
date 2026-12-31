# ChartKit 개발 문서

사용자는 [설치와 사용 예제](../README.md), 기여자는 [작업 진입점](../AGENTS.md)에서 시작한다.
문제가 나타난 차트와 실제 수정할 모듈이 다를 수 있다. 예를 들어 히스토그램 높이가 바뀌지 않으면
[크기 전환 이력](failures/rendering.md#r01)에서 공통 훅과 영향을 받는 일곱 차트를 확인한다.

## 작업별 경로

| 질문 | 시작점 | 다음 확인 |
| --- | --- | --- |
| 이 기능이 라이브러리 책임인가? | [구조와 경계](architecture/overview.md) | [컴포넌트별 책임](architecture/components.md) |
| 화면에 값이 잘못 그려지는가? | [렌더링 흐름](architecture/rendering.md) | [렌더링 실패 이력](failures/rendering.md) |
| 이벤트 대상이나 선택 범위가 다른가? | [공통 계약](reference/contracts.md) | [상호작용 실패 이력](failures/interaction.md) |
| 새 기능을 어디에 구현할까? | [개발 절차](playbooks/development.md) | [차트 추가와 변경](playbooks/chart.md) |
| 무엇을 검증해야 할까? | [테스트 실행과 범위](playbooks/testing.md) | [변경 리뷰](playbooks/review.md) |
| 같은 문제가 다시 발생했는가? | [실패 색인과 기록 절차](failures/README.md) | [설계 결정](decisions/README.md) |

## 문서 관리

| 정보 | 관리 위치 | 갱신 시점 |
| --- | --- | --- |
| 사용자에게 보이는 옵션·기본값·예제 | [루트 README](../README.md#props) | 공개 API가 바뀔 때 |
| 타입과 실제 공개 경로 | [공개 진입점](../src/index.ts) 및 차트별 `types.ts` | 타입·내보내기가 바뀔 때 |
| 여러 차트가 지켜야 하는 동작 | [공통 계약](reference/contracts.md) | 호환성 기준이 바뀔 때 |
| 상태 소유자·데이터 흐름 | [아키텍처](architecture/components.md) | 모듈 경계·사용 차트가 바뀔 때 |
| 개발자가 반복하는 절차 | [플레이북](playbooks/development.md) | 작업·검증 방식이 바뀔 때 |
| 재현된 결함과 방지 근거 | [실패 이력](failures/README.md) | 결함을 고치거나 재발을 확인할 때 |
| 장기적인 설계 선택의 이유 | [결정 기록](decisions/README.md) | 대안 중 하나를 채택하거나 대체할 때 |

각 규칙은 한 곳에 두고 다른 문서에서 링크한다.
해결된 문제의 현재 동작은 계약과 테스트에서 확인한다. 작업 중 메모와 실행 로그는 영구 문서에서 제외한다.
