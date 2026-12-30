// @vitest-environment jsdom
import { act } from 'react'
import type { ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type uPlot from 'uplot'
import type { AlignedData, SeriesConfig, TooltipPayload } from '../time-series'

const drawText = vi.fn()
const charts = vi.hoisted(() => [] as uPlot[])

vi.mock('uplot', async (importOriginal) => {
  const { default: Real } = await importOriginal<{ default: typeof uPlot }>()
  function Spy(...args: ConstructorParameters<typeof uPlot>) {
    const chart = new Real(...args)
    charts.push(chart)
    return chart
  }
  return { default: Object.assign(Spy, Real) }
})

const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 60)) })
const latest = () => charts[charts.length - 1]
const yRange = () => [latest().scales.y.min, latest().scales.y.max]

let root: Root
let host: HTMLElement
let modules: typeof import('../index')

beforeAll(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('Path2D', class {
    moveTo() {} lineTo() {} rect() {} arc() {} closePath() {} addPath() {} bezierCurveTo() {}
  })
  vi.stubGlobal('ResizeObserver', class {
    constructor(private callback: (entries: unknown[]) => void) {}
    observe() { this.callback([{ contentRect: { width: 400, height: 200 } }]) }
    disconnect() {}
  })
  const context = new Proxy({} as Record<string | symbol, unknown>, {
    get: (target, key) => key in target ? target[key]
      : key === 'fillText' ? drawText
      : key === 'measureText' ? (text: string) => ({ width: String(text).length * 6 }) : () => undefined,
  })
  HTMLCanvasElement.prototype.getContext = (() => context) as never
  modules = await import('../index')
})

beforeEach(() => {
  charts.length = 0
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  document.documentElement.removeAttribute('style')
})

async function render(element: ReactElement) {
  await act(async () => root.render(element))
  await settle()
}

const times = [1000, 1060, 1120]
const lineData: AlignedData = [times, [50, 60, 70]]
const lineSeries: SeriesConfig[] = [{ id: 'a', label: 'a', color: '#ff0000' }]
const barData: AlignedData = [times, [50, 50, 50], [30, 30, 30], [20, 20, 20]]
const barSeries: SeriesConfig[] = ['a', 'b', 'c'].map(id => ({ id, label: id, color: '#ff0000', type: 'bars' }))

describe('y-axis bounds', () => {
  it('applies both bounds, or one bound with the other side automatic', async () => {
    const { TimeSeriesChart } = modules
    await render(<TimeSeriesChart data={lineData} series={lineSeries} yMin={0} yMax={200} />)
    expect(yRange()).toEqual([0, 200])

    await render(<TimeSeriesChart data={lineData} series={lineSeries} yMin={0} />)
    expect(yRange()[0]).toBe(0)
    expect(yRange()[1]).toBeGreaterThanOrEqual(70)
  })

  it('applies to the secondary axis', async () => {
    const { TimeSeriesChart } = modules
    const series: SeriesConfig[] = [{ ...lineSeries[0], yAxis: 'right' }]
    await render(<TimeSeriesChart data={lineData} series={series} y2Min={10} y2Max={90} />)
    expect([latest().scales.y2.min, latest().scales.y2.max]).toEqual([10, 90])
  })

  it('applies to candlestick, scatter, and box plot charts', async () => {
    const { BoxPlotChart, CandlestickChart, ScatterChart } = modules
    const candles = times.map(time => ({ time, open: 50, high: 70, low: 40, close: 60 }))
    await render(<CandlestickChart data={candles} yMin={0} yMax={100} />)
    expect(yRange()).toEqual([0, 100])

    await render(<ScatterChart series={[{ label: 's', color: '#ff0000', xs: [1, 2], ys: [50, 60] }]} yMin={0} yMax={100} />)
    expect(yRange()).toEqual([0, 100])

    const boxes = [{ label: 's', color: '#ff0000', data: [{ min: 40, q1: 45, median: 50, q3: 55, max: 60 }] }]
    await render(<BoxPlotChart categories={['x']} series={boxes} yMin={0} yMax={100} />)
    expect(yRange()).toEqual([0, 100])
  })
})

describe('automatic ranges', () => {
  it('leaves room around the outermost scatter points on both axes', async () => {
    const { ScatterChart } = modules
    for (const [xs, ys] of [[[15, 16, 17], [1, 2, 3]], [[5], [5]], [[5, 5], [2, 2]]]) {
      await render(<ScatterChart series={[{ label: 's', color: '#ff0000', xs, ys }]} />)
      for (const [scale, values] of [['x', xs], ['y', ys]] as const) {
        const { min, max } = latest().scales[scale]
        expect(min).toBeLessThan(Math.min(...values))
        expect(max).toBeGreaterThan(Math.max(...values))
      }
    }
  })

  it('leaves room beyond the longest bar on each side and always shows zero', async () => {
    const { BarChart } = modules
    for (const orientation of ['horizontal', 'vertical'] as const) {
      const scale = orientation === 'horizontal' ? 'x' : 'y'
      for (const stacked of [false, true]) {
        for (const values of [[1, 2], [-2, -1], [-1.8, 1.8], [0, 0], [null, -3]]) {
          await render(<BarChart orientation={orientation} stacked={stacked} categories={['a', 'b']} series={[{ label: 's', color: '#ff0000', values }]} />)
          const { min, max } = latest().scales[scale] as { min: number; max: number }
          const numbers = values.map(v => v ?? 0)
          expect(min).toBeLessThan(max)
          expect(min).toBeLessThanOrEqual(0)
          expect(max).toBeGreaterThanOrEqual(0)
          if (Math.min(...numbers) < 0) expect(min).toBeLessThan(Math.min(...numbers))
          if (Math.max(...numbers) > 0) expect(max).toBeGreaterThan(Math.max(...numbers))
        }
      }
    }
  })

  it('fits both sides of a mixed-sign stack', async () => {
    const { BarChart } = modules
    for (const orientation of ['horizontal', 'vertical'] as const) {
      await render(<BarChart stacked orientation={orientation} categories={['a']} series={[5, -3, 2, -4].map((value, i) => ({ label: `s${i}`, color: '#ff0000', values: [value] }))} />)
      const { min, max } = latest().scales[orientation === 'horizontal' ? 'x' : 'y']
      expect(min).toBeLessThan(-7)
      expect(max).toBeGreaterThan(7)
    }
  })

  it('keeps explicit bounds of a bar chart', async () => {
    const { BarChart } = modules
    await render(<BarChart categories={['a']} series={[{ label: 's', color: '#ff0000', values: [5] }]} yMin={-1} yMax={20} />)
    expect(yRange()).toEqual([-1, 20])
  })
})

describe('time-series bars', () => {
  it('starts the automatic range at zero', async () => {
    const { TimeSeriesChart } = modules
    await render(<TimeSeriesChart data={barData} series={barSeries} barStack />)
    expect(yRange()[0]).toBe(0)
  })

  it('removes hidden series from the stack and keeps the controlled time range', async () => {
    const { TimeSeriesChart } = modules
    const timeRange: [number, number] = [0, 5000]
    await render(<TimeSeriesChart data={barData} series={barSeries} barStack timeRange={timeRange} />)
    expect(latest().data.slice(1).map(values => values[0])).toEqual([100, 80, 50])

    await act(async () => host.querySelector('button')!.click())
    await settle()
    const chart = latest()
    expect(charts).toHaveLength(1)
    expect(chart.data.slice(1, 3).map(values => values[0])).toEqual([50, 30])
    expect(chart.series[3].show).toBe(false)
    expect([chart.scales.x.min, chart.scales.x.max]).toEqual(timeRange)
    expect(chart.scales.y.max).toBeLessThan(100)
  })
})

describe('theme changes', () => {
  it('redraws only when a canvas token changes', async () => {
    const { TimeSeriesChart } = modules
    await render(<TimeSeriesChart data={lineData} series={lineSeries} />)
    expect(charts).toHaveLength(1)

    await act(async () => document.documentElement.setAttribute('data-unrelated', '1'))
    await settle()
    expect(charts).toHaveLength(1)

    await act(async () => document.documentElement.style.setProperty('--chartkit-grid', '#123456'))
    await settle()
    expect(charts).toHaveLength(2)
    expect((latest().axes[0].grid!.stroke as () => string)()).toBe('#123456')
  })
})

describe('time-series legends', () => {
  it.each(['list', 'table'] as const)('keeps %s visibility toggles interactive', async legendFormat => {
    const { TimeSeriesChart } = modules
    const changed = vi.fn()
    await render(<TimeSeriesChart data={lineData} series={lineSeries} legendFormat={legendFormat} onHiddenSeriesIdsChange={changed} />)
    const toggle = host.querySelector<HTMLElement>(legendFormat === 'list' ? '.ck-legend-btn' : '.ck-legend-row')!
    await act(async () => toggle.click())
    expect(changed).toHaveBeenLastCalledWith(['a'])
    expect(latest().series[1].show).toBe(false)
    await act(async () => toggle.click())
    expect(changed).toHaveBeenLastCalledWith([])
    expect(latest().series[1].show).toBe(true)
  })


  const headers = () => [...host.querySelectorAll('th')].map(cell => cell.textContent)
  const cells = () => [...host.querySelectorAll('td')].slice(1).map(cell => cell.textContent)

  it('keeps the default columns and shows total on request', async () => {
    const { TimeSeriesChart } = modules
    await render(<TimeSeriesChart data={lineData} series={lineSeries} legendFormat="table" />)
    expect(headers()).toEqual(['Name', 'Min', 'Max', 'Avg', 'Last'])
    expect(cells()).toEqual(['50', '70', '60', '70'])

    await render(<TimeSeriesChart data={lineData} series={lineSeries} legendFormat="table" legendColumns={['total', 'max']} />)
    expect(headers()).toEqual(['Name', 'Total', 'Max'])
    expect(cells()).toEqual(['180', '70'])
  })
})

describe('pinned tooltip', () => {
  let payload: TooltipPayload | null = null
  const renderTooltip = (next: TooltipPayload) => {
    payload = next
    return <span data-tooltip>{next.items.map(item => item.value).join()}</span>
  }
  const shown = () => host.querySelector('[data-tooltip]')?.textContent ?? null
  // uPlot suppresses clicks whose pointer moved since mousedown, so send the full event sequence.
  const send = (type: string, clientX: number, target: EventTarget = latest().over) =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX, clientY: 5 }))
  const xOf = (index: number) => {
    const chart = latest()
    return chart.valToPos(chart.data[0][index], 'x')
  }
  const hover = (index: number) => act(async () => { send('mousemove', xOf(index)) })
  const click = (index: number, moveBy = 0) => act(async () => {
    const x = xOf(index)
    send('mousemove', x)
    send('mousedown', x)
    if (moveBy) send('mousemove', x + moveBy)
    send('mouseup', x + moveBy, document)
    send('click', x + moveBy)
  })
  const chartWith = (data: AlignedData, pinnable = true) => {
    const { TimeSeriesChart } = modules
    return <TimeSeriesChart data={data} series={lineSeries} tooltip={{ pinnable }} renderTooltip={renderTooltip} />
  }

  it('stays on the clicked datum until clicked again', async () => {
    await render(chartWith(lineData))
    await click(1)
    await hover(2)
    expect([shown(), payload?.pinned]).toEqual(['60', true])

    await click(2)
    expect([shown(), payload?.pinned]).toEqual(['70', false])
  })

  it('pins on a tap that arrives before the cursor updates', async () => {
    await render(chartWith(lineData))
    await act(async () => {
      const x = xOf(1)
      send('mousedown', x)
      send('mouseup', x, document)
      send('click', x)
    })
    expect([shown(), payload?.pinned]).toEqual(['60', true])
  })

  it('tells custom item selection which visible item is nearest', async () => {
    const { TimeSeriesChart } = modules
    const series: SeriesConfig[] = [{ id: 'low', label: 'low', color: '#ff0000' }, { id: 'high', label: 'high', color: '#00ff00' }]
    const chart = (hidden: string[]) => (
      <TimeSeriesChart
        data={[times, [1, 1, 1], [100, 100, 100]]}
        series={series}
        hiddenSeriesIds={hidden}
        renderTooltip={renderTooltip}
        selectTooltipItems={(items, { nearestItem }) => nearestItem ? [nearestItem] : items}
      />
    )
    await render(chart([]))
    await hover(1)
    expect(payload?.items.map(item => item.id)).toEqual(['high'])

    await render(chart(['high']))
    await hover(2)
    expect(payload?.items.map(item => item.id)).toEqual(['low'])
  })

  it('is opt-in and ignores drags', async () => {
    await render(chartWith(lineData, false))
    await click(1)
    expect(payload?.pinned).toBe(false)

    await render(chartWith(lineData))
    await click(1, 20)
    expect(payload?.pinned).toBe(false)
  })

  it('releases on Escape and through the payload', async () => {
    await render(chartWith(lineData))
    for (const release of [
      () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
      () => payload!.unpin(),
    ]) {
      await click(1)
      expect(payload?.pinned).toBe(true)
      await act(async () => release())
      expect(shown()).toBeNull()
    }
  })

  it('follows its timestamp through data updates and releases when it is gone', async () => {
    await render(chartWith(lineData))
    await click(1)

    await render(chartWith([[1060, 1120, 1180], [65, 70, 80]]))
    expect([shown(), payload?.datumIndex, payload?.pinned]).toEqual(['65', 0, true])

    await render(chartWith([[1120, 1180, 1240], [70, 80, 90]]))
    expect(shown()).toBeNull()
  })
})

describe('marker and region hover', () => {
  it('reports enter and leave once, across re-creation and removal', async () => {
    const { TimeSeriesChart } = modules
    const events: string[] = []
    const element = (markers: { id: string; x: number }[]) => (
      <TimeSeriesChart
        data={lineData}
        series={lineSeries}
        markers={markers}
        regions={[{ id: 'r', xStart: 1050, xEnd: 1120 }]}
        onMarkerHover={marker => events.push(`marker ${marker?.id ?? null}`)}
        onRegionHover={region => events.push(`region ${region?.id ?? null}`)}
      />
    )
    const move = (time: number) => act(async () => {
      const chart = latest()
      chart.over.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: chart.valToPos(time, 'x') }))
    })

    await render(element([{ id: 'm', x: 1060 }]))
    await move(1060)
    await move(1060)
    expect(events).toEqual(['marker m'])

    await render(element([{ id: 'm', x: 1060 }]))
    await move(1060)
    expect(events).toEqual(['marker m'])

    await move(1100)
    expect(events.splice(0)).toEqual(['marker m', 'marker null', 'region r'])

    await move(1060)
    events.length = 0
    await render(element([]))
    expect(events).toEqual(['marker null'])
  })
})

describe('re-creation', () => {
  it('never leaves the container without a chart', async () => {
    const { TimeSeriesChart } = modules
    await render(<TimeSeriesChart data={lineData} series={lineSeries} />)
    expect(charts).toHaveLength(1)

    await act(async () => root.render(<TimeSeriesChart data={lineData} series={[...lineSeries]} />))
    expect(charts).toHaveLength(2)
    expect(host.querySelectorAll('.uplot')).toHaveLength(1)
    await settle()
    expect(charts).toHaveLength(2)
  })
})

describe('categorical series legends and bar labels', () => {
  const categories = ['a', 'b', 'c']
  const series = [{ id: 'latency', label: 'Latency', color: '#123456', values: [-5, null, 8] }]
  const props = { categories, series }

  it('keeps the mounted plot when the color key moves or disappears', async () => {
    const { BarChart, ScatterChart } = modules
    const formatters = { label: (s: string, ctx: { chartType: string }) => ctx.chartType + '/' + s }
    await render(<BarChart {...props} />)
    const first = latest()
    expect(host.querySelector('ul')).toBeNull()
    for (const position of ['left', 'right', 'top', 'bottom', 'none'] as const) {
      await render(<BarChart {...props} legendPosition={position} formatters={formatters} />)
      expect(latest()).toBe(first)
      expect(host.contains(first.root)).toBe(true)
      expect(host.querySelector('li')?.textContent).toBe(position === 'none' ? undefined : 'bar/Latency')
    }
    await render(<ScatterChart height="fill" series={[{ ...series[0], xs: [2], ys: [3] }]} legendPosition="right" formatters={formatters} />)
    expect(host.querySelector('li')?.textContent).toBe('scatter/Latency')
    expect(host.querySelector('li button')).toBeNull()
  })

  it('keeps scatter events tied to the same points when the legend changes', async () => {
    const { ScatterChart } = modules
    const points = [{ id: 'p', label: 'Points', color: 'red', xs: [1, 2], ys: [3, 4] }]
    const hover = vi.fn()
    for (const position of ['none', 'left', 'bottom'] as const) {
      await render(<ScatterChart series={points} legendPosition={position} onDatumHover={hover} />)
      expect(charts).toHaveLength(1)
      const chart = latest()
      hover.mockClear()
      chart.over.dispatchEvent(new MouseEvent('mousemove', {
        clientX: chart.valToPos(2, 'x'), clientY: chart.valToPos(4, 'y'),
      }))
      expect(hover).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ seriesId: 'p', datumIndex: 1, x: 2, y: 4 }))
    }
  })

  it('restores the default range, preserves explicit bounds and formats only present values', async () => {
    const { BarChart } = modules
    const value = vi.fn((v: number, ctx: { purpose: string }) => ctx.purpose === 'label' ? 'value=' + v : String(v))
    const formatters = { value }
    await render(<BarChart {...props} formatters={formatters} />)
    const initial = yRange()
    expect(value.mock.calls.some(([, ctx]) => ctx.purpose === 'label')).toBe(false)
    await render(<BarChart {...props} showValues yUnit="ms" formatters={formatters} />)
    expect(value.mock.calls.filter(([, ctx]) => ctx.purpose === 'label').map(([v]) => v)).toEqual([-5, 8])
    expect(value).toHaveBeenCalledWith(-5, expect.objectContaining({ purpose: 'label', seriesId: 'latency', unit: 'ms', axis: 'y' }))
    expect(yRange()[0]).toBeLessThanOrEqual(initial[0]!)
    expect(yRange()[1]).toBeGreaterThanOrEqual(initial[1]!)
    await render(<BarChart {...props} showValues yMin={-5} yMax={8} />)
    expect(yRange()).toEqual([-5, 8])
    await render(<BarChart {...props} showValues={false} />)
    expect(yRange()).toEqual(initial)
  })

  it('draws original segment values after formatter updates in both orientations', async () => {
    const { BarChart } = modules
    const stack = [...series, { ...series[0], id: 'other', values: [-4, null, 6] }]
    for (const orientation of ['horizontal', 'vertical'] as const) {
      for (const stacked of [true, false]) {
        const previousCount = charts.length
        for (const prefix of ['A', 'B']) {
          drawText.mockClear()
          await render(<BarChart categories={categories} series={stack} stacked={stacked} showValues orientation={orientation}
            formatters={{ value: (v, ctx) => ctx.purpose === 'label' ? prefix + v : String(v) }} />)
          const labels = new Set(drawText.mock.calls.map(([text]) => String(text)).filter(text => /^[AB]/.test(text)))
          expect(labels).toEqual(new Set([-5, 8, -4, 6].map(v => prefix + v)))
          expect(charts).toHaveLength(previousCount + 1)
        }
      }
    }
  })

  it('reserves room for formatted ends and recomputes it on resize without drift', async () => {
    const { BarChart } = modules
    await render(<BarChart {...props} orientation="horizontal" showValues
      formatters={{ value: (v, ctx) => ctx.purpose === 'label' ? `value=${v} ms` : String(v) }} />)
    const chart = latest()
    const initial = [chart.scales.x.min, chart.scales.x.max]
    for (const width of [400, 380, 400]) {
      chart.setSize({ width, height: 300 })
      await settle()
      expect(chart.valToPos(-5, 'x')).toBeGreaterThan(66)
      expect(chart.bbox.width - chart.valToPos(8, 'x')).toBeGreaterThan(60)
    }
    expect([chart.scales.x.min, chart.scales.x.max]).toEqual(initial)
    await render(<BarChart {...props} orientation="horizontal" showValues />)
    expect(latest()).toBe(chart)
    expect(chart.scales.x.min).toBeGreaterThan(initial[0]!)
    expect(chart.scales.x.max).toBeLessThan(initial[1]!)
  })

  it('keeps hover and click identity after resizing and toggling labels', async () => {
    const { BarChart } = modules
    const click = vi.fn(), hover = vi.fn()
    for (const showValues of [false, true, false]) {
      await render(<BarChart {...props} orientation="horizontal" showValues={showValues} onDatumClick={click} onDatumHover={hover} />)
      const chart = latest()
      chart.setSize({ width: 280, height: 230 })
      await settle()
      const { width, height } = chart.bbox
      chart.over.getBoundingClientRect = () => new DOMRect(0, 0, width, height)
      const point = { clientX: chart.valToPos(-2, 'x'), clientY: chart.valToPos(0, 'y') }
      click.mockClear()
      hover.mockClear()
      for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
        chart.over.dispatchEvent(new MouseEvent(type, { ...point, bubbles: true }))
      }
      for (const callback of [click, hover]) {
        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenCalledWith(expect.objectContaining({ seriesId: 'latency', datumIndex: 0, y: -5 }))
      }
      chart.over.dispatchEvent(new MouseEvent('mouseleave'))
      expect(hover).toHaveBeenLastCalledWith(null)
    }
  })
})
