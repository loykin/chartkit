# ChartKit 작업 진입점

`@loykin/chartkit`은 React 19, TypeScript, uPlot 기반 차트 라이브러리다.
먼저 [문서 색인](docs/README.md)에서 작업에 해당하는 경로를 확인한다.

| 작업 | 먼저 읽을 문서 |
| --- | --- |
| 변경 위치 결정 | [구조](docs/architecture/overview.md) → [컴포넌트별 책임](docs/architecture/components.md) |
| 기능 추가·버그 수정 | [개발 절차](docs/playbooks/development.md) → [관련 실패 이력](docs/failures/README.md) |
| 차트·속성·공개 타입 변경 | [차트 개발](docs/playbooks/chart.md) → [공통 계약](docs/reference/contracts.md) |
| 크기·축·Canvas·이벤트 변경 | [렌더링](docs/architecture/rendering.md) → [검증 범위](docs/playbooks/testing.md) |
| 리뷰·커밋 | [리뷰 기준](docs/playbooks/review.md) → [완료 검사](docs/playbooks/testing.md#checks) |

모든 버그는 수정 전에 실패하는 자동 테스트로 재현하고, 수정 후에도 테스트를 유지한다.
공통 코드 변경 시 다른 사용 차트까지 검사한다. 커밋 전 전체 `pnpm test`를 실행한다.
공개 API와 문서는 같은 변경에서 갱신한다. `dist/`는 직접 수정하지 않는다.
