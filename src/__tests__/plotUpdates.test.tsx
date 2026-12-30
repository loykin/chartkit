// @vitest-environment jsdom
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { drawText, host, latest, modules, pathRect, render, yRange } from './chartHarness'

const series = { label: 'S', color: '#2563eb' }

describe('distribution charts', () => {
  it('keeps constant boxes visible and includes changed outliers in automatic bounds', async () => {
    const box = { min: 5, q1: 5, median: 5, q3: 5, max: 5 }
    const show = (outliers: number[]) => render(<modules.BoxPlotChart categories={['A']}
      series={[{ ...series, data: [{ ...box, outliers }] }]} />)
    await show([-50, 70])
    expect(yRange()[0]).toBeLessThan(-50)
    expect(yRange()[1]).toBeGreaterThan(70)
    await show([])
    expect(yRange()[0]).toBeLessThan(5)
    expect(yRange()[1]).toBeGreaterThan(5)
    expect(Number.isFinite(latest().valToPos(5, 'y'))).toBe(true)
  })

  it.each([
    { name: 'single cell', xs: [1], ys: [2], cells: 1 },
    { name: 'single row', xs: [1, 2], ys: [2, 2], cells: 2 },
    { name: 'single column', xs: [1, 1], ys: [2, 3], cells: 2 },
    { name: 'sparse grid', xs: [1, 2, 2], ys: [2, 3, 3], cells: 2 },
  ])('draws finite nonempty heatmap tiles for a $name', async ({ xs, ys, cells }) => {
    await render(<modules.HeatmapChart xs={xs} ys={ys} xTime={false} xBinSize={1} yBinSize={1} />)
    pathRect.mockClear()
    latest().redraw(true, true)
    await act(async () => {})
    expect(pathRect.mock.calls).toHaveLength(cells)
    for (const rect of pathRect.mock.calls) {
      expect(rect.every(Number.isFinite)).toBe(true)
      expect(Math.abs(rect[2])).toBeGreaterThan(0)
      expect(Math.abs(rect[3])).toBeGreaterThan(0)
    }
  })

  it('updates histogram data, normalization and hover callbacks without stale bin values', async () => {
    const values = [0, 1, 2, 4]
    const previous = vi.fn(), next = vi.fn()
    await render(<modules.HistogramChart values={values} bins={2} onDatumHover={previous} />)
    const chart = latest()
    expect(chart.data).toEqual([[0, 2], [2, 2]])
    await render(<modules.HistogramChart values={values} bins={4} normalize id="new" onDatumHover={next} />)
    expect(latest()).toBe(chart)
    expect(chart.data).toEqual([[0, 1, 2, 3], [25, 25, 25, 25]])
    chart.over.dispatchEvent(new MouseEvent('mousemove', { clientX: chart.valToPos(2, 'x'), clientY: chart.valToPos(10, 'y') }))
    expect(next).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ seriesId: 'new', datumIndex: 2, x: 2, y: 25 }))
    expect(previous).not.toHaveBeenCalled()
    await render(<modules.HistogramChart values={[3, 3, 3]} bins={2} />)
    expect(latest().data[1]).toEqual([3, 0])
  })

  it('redraws histogram axis units without a data change', async () => {
    const values = [0, 1, 2, 4]
    await render(<modules.HistogramChart values={values} bins={3} xUnit="ms" />)
    const chart = latest()
    drawText.mockClear()
    await render(<modules.HistogramChart values={values} bins={3} xUnit="seconds" />)
    expect(latest()).toBe(chart)
    expect(drawText.mock.calls.some(([label]) => String(label).endsWith('seconds'))).toBe(true)
  })
})

const times = [1000, 1060, 1120]
const candles = times.map((time, i) => ({ time, open: 20, low: 10, high: 40, close: 30 + i, volume: i * 10 }))

describe('shared time selection', () => {
  it.each(['time series', 'candlestick'])('%s sorts and clamps a reversed drag and cleans up interrupted drags', async name => {
    const onSelect = vi.fn(), onTimeRangeChange = vi.fn()
    const props = { onSelect, onTimeRangeChange, selectionMode: 'x' as const }
    await render(name === 'time series'
      ? <modules.TimeSeriesChart {...props} data={[times, [20, 25, 30]]} series={[series]} />
      : <modules.CandlestickChart {...props} data={candles} />)
    const chart = latest()
    const drag = (target: EventTarget, type: string, clientX: number, clientY = 20) =>
      target.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }))
    drag(chart.over, 'mousedown', 20)
    drag(window, 'mouseup', 20, 70)
    expect(onSelect).not.toHaveBeenCalled()
    drag(chart.over, 'mousedown', chart.bbox.width + 5)
    drag(window, 'mousemove', -10)
    drag(window, 'mouseup', -10)
    const expected = [chart.scales.x.min, chart.scales.x.max]
    expect(onSelect).toHaveBeenCalledExactlyOnceWith({ timeRange: expected, yRange: undefined })
    expect(onTimeRangeChange).toHaveBeenCalledExactlyOnceWith(expected)
    drag(chart.over, 'mousedown', 15)
    await render(<></>)
    drag(window, 'mouseup', 100)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('updates candle OHLCV legend and axis visibility when replacing the data', async () => {
    const formatters = { time: (time: number) => 'T' + time }
    await render(<modules.CandlestickChart data={candles} formatters={formatters} showXAxis={false} />)
    expect(latest().axes[0].show).toBe(false)
    expect(host.textContent).toContain('T1120')
    expect(host.textContent).toContain('V 20')
    await render(<modules.CandlestickChart data={[candles[0]]} formatters={formatters} showXAxis />)
    expect(latest().axes[0].show).toBe(true)
    expect(host.textContent).toContain('T1000')
    expect(host.textContent).toContain('V 0')
    expect(host.textContent).not.toContain('T1120')
  })
})

describe('axis and selection transitions', () => {
  it('respects heatmap value bounds and restores automatic cell edges after rebinning', async () => {
    const data = { xs: [1000, 1060], ys: [0, 10], xBinSize: 60, yBinSize: 5 }
    await render(<modules.HeatmapChart {...data} yMin={-20} yMax={20} />)
    expect(yRange()).toEqual([-20, 20])
    await render(<modules.HeatmapChart {...data} yBinSize={10} />)
    expect(yRange()).toEqual([-5, 15])
    expect(latest().scales.x.min).toBe(930)
    expect(latest().scales.x.max).toBe(1050)
  })

  it.each(['none', 'y', 'xy'] as const)('only emits valid ranges for %s mode', async selectionMode => {
    const onSelect = vi.fn()
    await render(<modules.CandlestickChart data={candles} selectionMode={selectionMode} onSelect={onSelect} />)
    const chart = latest()
    const drag = (clientX: number, clientY: number) => {
      chart.over.dispatchEvent(new MouseEvent('mousedown', { clientX: 20, clientY: 20 }))
      window.dispatchEvent(new MouseEvent('mouseup', { clientX, clientY }))
    }
    drag(100, 20)
    expect(onSelect).not.toHaveBeenCalled()
    drag(100, 100)
    if (selectionMode === 'none') {
      expect(onSelect).not.toHaveBeenCalled()
      return
    }
    expect(onSelect).toHaveBeenCalledExactlyOnceWith({
      timeRange: selectionMode === 'xy' ? [chart.posToVal(20, 'x'), chart.posToVal(100, 'x')] : undefined,
      yRange: [chart.posToVal(100, 'y'), chart.posToVal(20, 'y')],
    })
  })

  it('discards a stale candle tooltip and legend when the data is replaced', async () => {
    const formatters = { time: (time: number) => 'T' + time }
    const show = (data: typeof candles) => render(<modules.CandlestickChart data={data} formatters={formatters}
      renderTooltip={({ candle }) => <output>{candle.time}</output>} />)
    await show(candles)
    const chart = latest()
    await act(async () => chart.setCursor({ left: chart.valToPos(1060, 'x'), top: 10 }))
    expect(host.querySelector('output')?.textContent).toBe('1060')
    await show([candles[0]])
    expect(host.querySelector('output')).toBeNull()
    expect(host.textContent).toContain('T1000')
    expect(host.textContent).not.toContain('T1060')
  })
})

it('passes candle identity, zero volume and price units to the provider tooltip', async () => {
  const tooltip = vi.fn(() => <output>provider</output>)
  await render(<modules.ChartKitProvider renderTooltip={tooltip}
    formatters={{ value: (v, ctx) => String(v) + (ctx.unit ?? '') }}>
    <modules.CandlestickChart data={candles} yUnit="USD" />
  </modules.ChartKitProvider>)
  const chart = latest()
  await act(async () => chart.setCursor({ left: chart.valToPos(1000, 'x'), top: 20 }))
  expect(host.querySelector('output')?.textContent).toBe('provider')
  expect(tooltip).toHaveBeenLastCalledWith(expect.objectContaining({
    chartType: 'candlestick', datumIndex: 0, xValue: 1000,
    items: expect.arrayContaining([
      expect.objectContaining({ id: 'close', formattedValue: '30USD' }),
      expect.objectContaining({ id: 'volume', value: 0, formattedValue: '0' }),
    ]),
  }))
})

it('keeps time-series datum IDs and values aligned across reorder and visibility changes', async () => {
  const a = { ...series, id: 'a' }, b = { ...series, id: 'b' }
  const low = [10, 11, 12], high = [30, 31, 32]
  const hover = vi.fn()
  for (const reorder of [false, true]) {
    await render(<modules.TimeSeriesChart data={reorder ? [times, high, low] : [times, low, high]}
      series={reorder ? [b, a] : [a, b]} hiddenSeriesIds={['a']} onDatumHover={hover} />)
    const chart = latest()
    hover.mockClear()
    await act(async () => {
      chart.over.dispatchEvent(new MouseEvent('mousemove', { clientX: chart.valToPos(1060, 'x'), clientY: chart.valToPos(31, 'y') }))
    })
    expect(hover).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ seriesId: 'b', datumIndex: 1, x: 1060, y: 31 }))
  }
})
