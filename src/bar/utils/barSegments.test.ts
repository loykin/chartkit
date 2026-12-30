import { describe, expect, it } from 'vitest'
import type uPlot from 'uplot'
import { resolveBarSegments } from './barSegments'
import { resolveBarDatumEvent } from './datumEvent'

const series = [[5, 4], [-3, null], [2, NaN], [-4, -6]].map((values, i) => ({
  id: `s${i}`, label: `s${i}`, color: '#000', values,
}))

describe('resolveBarSegments', () => {
  it('stacks positives and negatives away from zero', () => {
    expect(resolveBarSegments(series, 2, true)).toEqual([
      [[0, 5], [0, 4]], [[0, -3], null], [[5, 7], null], [[-3, -7], [0, -6]],
    ])
  })

  it('starts every grouped bar at zero', () => {
    expect(resolveBarSegments(series, 1, false)).toEqual([[[0, 5]], [[0, -3]], [[0, 2]], [[0, -4]]])
  })

  it('skips categories a series has no value for', () => {
    expect(resolveBarSegments([{ label: 's', color: '#000', values: [1] }], 2, true)).toEqual([[[0, 1], null]])
  })
})

describe('resolveBarDatumEvent', () => {
  it('hits the stacked bar drawn under the pointer', () => {
    const chart = {
      over: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }) },
      valToPos: (value: number, scale: string) => scale === 'x' ? value * 100 + 50 : 100 - value * 10,
    } as unknown as uPlot
    const segments = resolveBarSegments(series, 2, true)
    const hit = (value: number) => resolveBarDatumEvent(
      chart, { clientX: 50, clientY: 100 - value * 10 } as MouseEvent,
      ['a', 'b'], series, segments, 'vertical', true,
    )
    expect([4, 6, -2, -5].map(value => hit(value)?.seriesId)).toEqual(['s0', 's2', 's1', 's3'])
    expect(hit(-5)?.y).toBe(-4)
    expect(hit(8)).toBeNull()
  })
})
