// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { act } from 'react'
import { charts, host, latest, modules, render, pathRect } from './chartHarness'
import { getBarGaugeGeometry } from '../bar-gauge/utils'
const series = [{ label: 'a', color: 'red' }]
it('keeps missing bar gauge values empty across zero', () =>
  expect(
    getBarGaugeGeometry({ id: 'a', label: 'a', value: null, min: -100, max: 100 }).segmentSize,
  ).toBe(0))
it('preserves line values in a mixed bar stack', async () => {
  await render(
    <modules.TimeSeriesChart
      barStack
      series={[
        { ...series[0], type: 'bars' },
        { label: 'b', color: 'blue', type: 'line' },
      ]}
      data={[
        [10, 20],
        [3, 4],
        [20, 30],
      ]}
    />,
  )
  const chart = latest()
  expect(chart.data[chart.series.findIndex(s => s.label === 'b')]).toEqual([20, 30])
})

it('includes the final histogram edge', async () => {
  await render(<modules.HistogramChart values={[0, 1, 2, 4]} bins={2} />)
  expect(latest().scales.x.max).toBeGreaterThanOrEqual(4)
})

it('targets the right half of the current histogram bin', async () => {
  const hover = vi.fn()
  await render(<modules.HistogramChart values={[0, 1, 2, 4]} bins={2} onDatumHover={hover} />)
  const c = latest()
  c.over.dispatchEvent(
    new MouseEvent('mousemove', { clientX: c.valToPos(1.6, 'x'), clientY: c.valToPos(1, 'y') }),
  )
  expect(hover.mock.calls[0][0]?.datumIndex).toBe(0)
})

it('draws a partially visible heatmap cell', async () => {
  pathRect.mockClear()
  await render(
    <modules.HeatmapChart
      xs={[1, 1]}
      ys={[0, 1]}
      xTime={false}
      xBinSize={1}
      yBinSize={1}
      yMin={0.2}
      yMax={1.5}
    />,
  )
  expect(pathRect).toHaveBeenCalledTimes(2)
})

it('bins a large histogram without argument expansion', async () => {
  await render(<modules.HistogramChart values={Array(250000).fill(1)} />)
  expect(latest().data[1][0]).toBe(250000)
})

it('renders a large series with the legend disabled', async () => {
  await render(
    <modules.TimeSeriesChart
      series={series}
      legendPosition="none"
      data={[Array.from({ length: 250000 }, (_, i) => i), Array(250000).fill(1)]}
    />,
  )
  expect(latest().data[0]).toHaveLength(250000)
})

it('preserves an internally set x range on data refresh without timeRange', async () => {
  const show = (n: number) =>
    render(
      <modules.TimeSeriesChart
        series={series}
        data={[
          [10, 20, 30, 40],
          [n, 2, 3, 4],
        ]}
      />,
    )
  await show(1)
  latest().setScale('x', { min: 20, max: 30 })
  await Promise.resolve()
  expect(latest().scales.x.min).toBe(20)
  await show(2)
  expect(charts).toHaveLength(1)
  expect(latest().scales.x.min).toBe(20)
})

it('repeats the same controlled pie request until accepted', async () => {
  const fn = vi.fn()
  await render(
    <modules.PieChart
      slices={[{ id: 'a', value: 1, label: 'a', color: 'red' }]}
      legendPosition="right"
      hiddenSliceIds={[]}
      onHiddenSliceIdsChange={fn}
    />,
  )
  for (let i = 0; i < 2; i++) await act(async () => host.querySelector('button')!.click())
  expect(fn.mock.calls.map((c) => c[0])).toEqual([['a'], ['a']])
})

it('keeps controlled time series visible until accepted', async () => {
  const fn = vi.fn()
  await render(
    <modules.TimeSeriesChart
      data={[
        [10, 20],
        [3, 4],
      ]}
      series={[{ ...series[0], id: 'a' }]}
      hiddenSeriesIds={[]}
      onHiddenSeriesIdsChange={fn}
    />,
  )
  await act(async () => host.querySelector('button')!.click())
  expect(fn).toHaveBeenCalledExactlyOnceWith(['a'])
  expect(latest().series[1].show).toBe(true)
})

it('excludes invisible scatter points from hover', async () => {
  const hover = vi.fn()
  await render(
    <modules.ScatterChart
      yMin={0}
      yMax={100}
      series={[{ ...series[0], xs: [1, 2, 3], ys: [50, -0.1, 50] }]}
      onDatumHover={hover}
    />,
  )
  const c = latest()
  c.over.dispatchEvent(
    new MouseEvent('mousemove', { clientX: c.valToPos(2, 'x'), clientY: c.valToPos(0, 'y') - 1 }),
  )
  expect(hover.mock.calls[0][0]).toBeNull()
})

it('renders a large stat sparkline', async () => {
  await render(<modules.StatChart value={1} sparkline={Array(250000).fill(1)} />)
  expect(host.querySelector('polyline')).toBeTruthy()
})

it('applies the controlled range', async () => {
  await render(
    <modules.TimeSeriesChart
      series={series}
      data={[
        [10, 20, 30, 40],
        [1, 2, 3, 4],
      ]}
      timeRange={[20, 30]}
    />,
  )
  expect(latest().scales.x.min).toBe(20)
})

it('synchronizes visibility across two charts', async () => {
  const props = {
    series: [{ ...series[0], id: 'a' }],
    sync: { id: 'shared', series: true },
    data: [
      [10, 20],
      [3, 4],
    ] as [number[], number[]],
  }
  await render(
    <>
      <modules.TimeSeriesChart {...props} />
      <modules.TimeSeriesChart {...props} />
    </>,
  )
  await act(async () => host.querySelector('button')!.click())
  expect(charts.map((c) => c.series[1].show)).toEqual([false, false])
})

it('matches synchronized series by ID and isolates cursor-only and unrelated charts', async () => {
  const a = { ...series[0], id: 'a' }, b = { ...series[0], id: 'b' }
  const data: [number[], number[], number[]] = [[10, 20], [3, 4], [5, 6]]
  const shared = { id: 'group' }
  const show = (hidden: string[]) => render(<>
    <modules.TimeSeriesChart series={[a, b]} data={data} hiddenSeriesIds={hidden} sync={shared} />
    <modules.TimeSeriesChart series={[b, a]} data={data} sync={shared} />
    <modules.TimeSeriesChart series={[a, b]} data={data} sync={{ ...shared, series: false }} />
    <modules.TimeSeriesChart series={[a, b]} data={data} sync={{ id: 'other' }} />
  </>)
  await show([])
  await act(async () => host.querySelector('button')!.click())
  expect(charts.every(chart => chart.series[1].show && chart.series[2].show)).toBe(true)
  await show(['a'])
  const plots = charts.slice(-4)
  expect(plots.map(chart => chart.series.slice(1).map(s => s.show))).toEqual([
    [false, true], [true, false], [true, true], [true, true],
  ])
})

it('keeps automatic time bounds live when appending samples to existing plots', async () => {
  const show = (times: number[]) => render(<>
    <modules.TimeSeriesChart series={series} data={[times, times]} />
    <modules.CandlestickChart data={times.map(time => ({ time, open: 1, high: 4, low: 0, close: 2 }))} />
  </>)
  await show([10, 20])
  await show([10, 20, 30])
  expect(charts.map(chart => chart.scales.x.max)).toEqual([30, 30])
})

it('retains time plots when the same range and fresh callbacks are supplied', async () => {
  const show = (n: number) => render(<>
    <modules.TimeSeriesChart series={series} data={[[10, 20], [n, n]]} timeRange={[5, 25]} onSelect={vi.fn()} />
    <modules.CandlestickChart timeRange={[5, 25]} onSelect={vi.fn()}
      data={[10, 20].map(time => ({ time, open: 1, high: 4, low: 0, close: n }))} />
  </>)
  await show(2)
  await show(3)
  expect(charts).toHaveLength(2)
  expect(charts.map(c => [c.scales.x.min, c.scales.x.max])).toEqual([[5, 25], [5, 25]])
})

it('isolates bar stacks by axis and preserves the input identity of a line', async () => {
  const hover = vi.fn()
  const bar = { ...series[0], type: 'bars' as const }
  await render(<modules.TimeSeriesChart barStack onDatumHover={hover}
    series={[bar, { ...bar, yAxis: 'right' }, { ...series[0], id: 'line' }, bar]}
    data={[[10, 20], [1, 1], [100, 100], [7, 7], [2, 2]]}
    yMin={0} yMax={10} y2Min={0} y2Max={200} />)
  const chart = latest()
  expect(chart.data.slice(1).map(values => values[0])).toEqual([3, 100, 1, 7])
  chart.over.dispatchEvent(new MouseEvent('mousemove', {
    clientX: chart.valToPos(10, 'x'), clientY: chart.valToPos(7, 'y'),
  }))
  expect(hover).toHaveBeenCalledWith(expect.objectContaining({ seriesId: 'line', y: 7 }))
})

it.each([
  ['line', false], ['candle', false], ['line', true], ['candle', true],
] as const)('refreshes stationary %s hover until its timestamp disappears (zoom %s)', async (kind, zoom) => {
  const timeRange: [number, number] | undefined = zoom ? [15, 25] : undefined
  const show = (value: number, times = [10, 20, 30]) => render(kind === 'line'
    ? <modules.TimeSeriesChart series={series} timeRange={timeRange} data={[times, times.map(() => value)]}
        renderTooltip={p => <output>{p.timestamp}/{p.items[0].value}</output>} />
    : <modules.CandlestickChart timeRange={timeRange}
        data={times.map(time => ({ time, open: 1, high: 5, low: 0, close: value }))}
        renderTooltip={p => <output>{p.candle.time}/{p.candle.close}</output>} />)
  await show(2)
  const chart = latest()
  await act(async () => chart.setCursor({ left: chart.valToPos(20, 'x'), top: 20 }))
  expect(host.querySelector('output')?.textContent).toBe('20/2')
  await show(3)
  expect(host.querySelector('output')?.textContent).toBe('20/3')
  await show(4, [40, 50, 60])
  expect(host.querySelector('output')).toBeNull()
  expect(latest()).toBe(chart)
})
