// @vitest-environment jsdom
import { act } from 'react'
import type { ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type uPlot from 'uplot'
import type { AlignedData, SeriesConfig } from '../time-series'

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
      : key === 'measureText' ? () => ({ width: 10 }) : () => undefined,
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
