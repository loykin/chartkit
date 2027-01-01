# Working on ChartKit

`@loykin/chartkit` is a React 19 chart library built with TypeScript and uPlot.
Start with the [documentation index](docs/README.md) to find the relevant guide.

| Task | Read first |
| --- | --- |
| Decide where to make a change | [Architecture](docs/architecture/overview.md) → [Component responsibilities](docs/architecture/components.md) |
| Add a feature or fix a bug | [Development workflow](docs/playbooks/development.md) → [Related failures](docs/failures/README.md) |
| Change a chart, prop, or public type | [Chart development](docs/playbooks/chart.md) → [Shared contracts](docs/reference/contracts.md) |
| Change sizing, axes, canvas drawing, or events | [Rendering](docs/architecture/rendering.md) → [Test coverage](docs/playbooks/testing.md) |
| Review or commit changes | [Review criteria](docs/playbooks/review.md) → [Final checks](docs/playbooks/testing.md#checks) |

Reproduce each bug with a failing automated test before fixing it. Keep the test after the fix.
When changing shared code, check every chart that uses it. Run the full `pnpm test` suite before committing.
Update public APIs and their documentation together. Never edit `dist/` directly.
