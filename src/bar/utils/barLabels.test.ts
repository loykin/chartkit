import { describe, expect, it } from 'vitest'
import { labelRange, placeBarLabel } from './barLabels'

const bounds = { min: -10, max: 10, fixedMin: false, fixedMax: false }
const bbox = { left: 0, top: 0, width: 200, height: 200 }
const bar = { size: 40, center: 50, from: 100, to: 150 }
const label = { width: 24, height: 12, text: '5', negative: false }

describe('bar label layout', () => {
  it('reserves the requested pixels and respects explicit bounds', () => {
    const margins = { before: 30, after: 10, lowest: -10, highest: 10 }
    const { min, max } = labelRange(bounds, 200, margins)
    const pixels = 200 / (max - min)
    expect((-10 - min) * pixels).toBeCloseTo(30)
    expect((max - 10) * pixels).toBeCloseTo(10)
    expect(labelRange(bounds, 200, { ...margins, lowest: -5, highest: 5 })).toEqual({ min: -10, max: 10 })
    expect(labelRange({ ...bounds, fixedMin: true }, 200, margins).min).toBe(-10)
    expect(labelRange({ ...bounds, fixedMax: true }, 200, margins).max).toBe(10)
    expect(labelRange(bounds, 10, { ...margins, before: 300, after: 300 })).toEqual({ min: -20, max: 20 })
  })

  it('places grouped values past their signed end, or in the middle of a stack', () => {
    for (const vertical of [true, false]) {
      for (const negative of [true, false]) {
        const direction = vertical === negative ? 1 : -1
        const segment = { ...bar, to: 100 + 50 * direction }
        const axis = vertical ? 'y' : 'x'
        const value = { ...label, negative }
        const outside = placeBarLabel(value, segment, bbox, vertical, false, 1)!
        expect((outside[axis] - segment.to) * direction).toBeGreaterThan(0)
        const inside = placeBarLabel(value, segment, bbox, vertical, true, 1)!
        expect(inside[axis]).toBe(100 + 25 * direction)
      }
    }
  })

  it('omits crowded, clipped and tiny segment labels', () => {
    expect(placeBarLabel(label, { ...bar, size: 12 }, bbox, true, false, 1)).toBeNull()
    expect(placeBarLabel(label, { ...bar, to: 198 }, bbox, false, false, 1)).toBeNull()
    expect(placeBarLabel(label, { ...bar, to: 102 }, bbox, false, true, 1)).toBeNull()
    expect(placeBarLabel(label, { ...bar, to: 100 }, bbox, true, true, 1)).toBeNull()
  })
})
