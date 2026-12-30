// @vitest-environment jsdom
import { StrictMode } from 'react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import type { BaseChartProps } from '../index'
import { host, latest, modules, observers, render, settle } from './chartHarness'

const series = { label: 'S', color: '#123456' }
const categories = ['A']
const candles = [1000, 1060].map(time => ({ time, open: 2, low: 1, high: 4, close: 3 }))
const box = { min: 1, q1: 2, median: 3, q3: 4, max: 5 }

interface Scenario {
  name: string
  draw: (props: BaseChartProps, empty: boolean) => ReactElement
  content: string
  supportsEmpty?: boolean
}

const scenarios: Scenario[] = [
  { name: 'time series', content: '.uplot', draw: (p, empty) =>
    <modules.TimeSeriesChart {...p} series={[series]} data={empty ? [[], []] : [[1000, 1060], [2, 3]]} /> },
  { name: 'candlestick', content: '.uplot', draw: (p, empty) =>
    <modules.CandlestickChart {...p} data={empty ? [] : candles} /> },
  { name: 'bar', content: '.uplot', draw: (p, empty) =>
    <modules.BarChart {...p} categories={empty ? [] : categories} series={[{ ...series, values: [2] }]} /> },
  { name: 'scatter', content: '.uplot', draw: (p, empty) =>
    <modules.ScatterChart {...p} series={empty ? [] : [{ ...series, xs: [1], ys: [2] }]} /> },
  { name: 'box plot', content: '.uplot', draw: (p, empty) =>
    <modules.BoxPlotChart {...p} categories={empty ? [] : categories} series={[{ ...series, data: [box] }]} /> },
  { name: 'heatmap', content: '.uplot', draw: (p, empty) =>
    <modules.HeatmapChart {...p} xs={empty ? [] : [1, 2]} ys={empty ? [] : [2, 3]} xBinSize={1} yBinSize={1} /> },
  { name: 'histogram', content: '.uplot', draw: (p, empty) =>
    <modules.HistogramChart {...p} values={empty ? [] : [1, 2, 3]} /> },
  { name: 'pie', content: 'canvas', draw: (p, empty) =>
    <modules.PieChart {...p} slices={empty ? [] : [{ ...series, value: 2 }]} /> },
  { name: 'bar gauge', content: 'button', draw: (p, empty) =>
    <modules.BarGaugeChart {...p} items={empty ? [] : [{ id: 'a', label: 'A', value: 2 }]} onItemClick={() => {}} /> },
  { name: 'gauge', content: 'canvas', supportsEmpty: false, draw: p =>
    <modules.GaugeChart {...p} value={42} /> },
  { name: 'stat', content: 'polyline', supportsEmpty: false, draw: p =>
    <modules.StatChart {...p} value={42} sparkline={[1, 2]} /> },
]

describe('chart lifecycle in StrictMode', () => {
  it.each(scenarios)('$name recovers from loading and errors and releases observers', async ({ draw, content, supportsEmpty }) => {
    const show = (state: BaseChartProps, empty = false) => render(<StrictMode>{draw({
      height: 'fill',
      renderEmpty: () => 'empty-state',
      renderLoading: () => 'loading-state',
      renderError: error => 'error-' + error.message,
      ...state,
    }, empty)}</StrictMode>)

    await show({ isLoading: true }, true)
    expect(host.textContent).toContain('loading-state')
    expect(host.textContent).not.toContain('empty-state')
    await show({})
    expect(host.querySelectorAll(content)).toHaveLength(1)
    expect(host.textContent).not.toContain('loading-state')
    const active = observers.size
    expect([...observers.keys()].every(el => host.contains(el))).toBe(true)

    await show({ error: new Error('offline'), isLoading: true }, true)
    expect(host.textContent).toBe('error-offline')
    expect(host.querySelector(content)).toBeNull()
    expect(observers.size).toBe(0)
    if (supportsEmpty !== false) {
      await show({}, true)
      expect(host.textContent).toBe('empty-state')
      expect(host.querySelector(content)).toBeNull()
    }
    await show({})
    expect(host.querySelectorAll(content)).toHaveLength(1)
    expect(observers.size).toBe(active)
    expect([...observers.keys()].every(el => host.contains(el))).toBe(true)
    await render(<></>)
    expect(observers.size).toBe(0)
  })
})

it.each(scenarios.filter(test => test.content === '.uplot'))(
  '$name coalesces resizes and releases the old observer when leaving fill mode',
  async ({ draw }) => {
    await render(draw({ height: 'fill' }, false))
    const chart = latest()
    const [resize] = observers.values()
    resize(260, 180)
    resize(500, 250)
    await settle()
    expect(latest()).toBe(chart)
    expect([chart.width, chart.height]).toEqual([500, 250])
    await render(draw({ height: 180 }, false))
    expect([...observers.values()]).not.toContain(resize)
    expect(latest().height).toBe(180)
    expect(host.querySelectorAll('canvas')).toHaveLength(1)
  },
)
