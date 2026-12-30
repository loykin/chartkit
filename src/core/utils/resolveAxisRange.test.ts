// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest'

let resolveAxisRange: typeof import('./resolveAxisRange').resolveAxisRange

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
  ;({ resolveAxisRange } = await import('./resolveAxisRange'))
})

describe('resolveAxisRange', () => {
  it('reaches zero for bars on either side of the axis', () => {
    expect(resolveAxisRange(50, 70, { includeZero: true })[0]).toBe(0)
    expect(resolveAxisRange(-70, -50, { includeZero: true })[1]).toBe(0)
  })

  it('never returns an inverted range', () => {
    for (const bounds of [{ min: 500 }, { max: 1 }, { min: 9, max: 3 }]) {
      const [lower, upper] = resolveAxisRange(50, 70, bounds) as [number, number]
      expect(lower).toBeLessThan(upper)
    }
    expect(resolveAxisRange(50, 70, { min: 500 })[0]).toBe(500)
    expect(resolveAxisRange(50, 70, { max: 1 })[1]).toBe(1)
  })

  it('has no automatic range without data', () => {
    expect(resolveAxisRange(null, null, { min: 0 })).toEqual([null, null])
    expect(resolveAxisRange(null, null, { min: 0, max: 10 })).toEqual([0, 10])
  })
})
