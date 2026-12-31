import { describe, expect, it } from 'vitest'
import type uPlot from 'uplot'
import type { AlignedData } from '../types'
import { seriesLayout } from './stackSeries'
import { findNearestChartSeries } from './nearestSeries'

// One CSS pixel per unit, with zero at 300px.
const at = (value: number) => 300 - value

function nearestInput(values: (number | null)[], pointer: number, visible = values.map(() => true)) {
  const data = [[0], ...values.map(value => [value])] as AlignedData
  const layout = seriesLayout(values.map(() => ({ type: 'bars', label: 'A', color: 'red' })), true)
  const { toInputSeriesIndex, isStacked } = layout
  const chart = {
    series: [{}, ...values.map((_, i) => ({ scale: 'y', show: visible[toInputSeriesIndex(i + 1)] }))],
    data: layout.project(data, visible),
    valToPos: at,
  } as unknown as uPlot
  const found = findNearestChartSeries(chart, 0, at(pointer), { data, toInputSeriesIndex, isStacked })
  return found === undefined ? undefined : toInputSeriesIndex(found)
}

describe('findNearestChartSeries for stacked bars', () => {
  it('picks the segment under the pointer', () => {
    expect(nearestInput([100, 10, 100], 30)).toBe(0)
    expect(nearestInput([100, 10, 100], 105)).toBe(1)
    expect(nearestInput([100, 10, 100], 125)).toBe(2)
  })

  it('keeps opposite signs on separate baselines', () => {
    expect(nearestInput([100, -10, 10], -5)).toBe(1)
    expect(nearestInput([100, -10, 10], 105)).toBe(2)
  })

  it('picks the top segment above the stack', () => {
    expect(nearestInput([100, 10, 100], 250)).toBe(2)
  })

  it('ignores missing, empty, and hidden series', () => {
    expect(nearestInput([100, null, 0], 100)).toBe(0)
    expect(nearestInput([100, 50, 100], 125, [true, false, true])).toBe(2)
    expect(nearestInput([null, null], 10)).toBeUndefined()
  })
})
