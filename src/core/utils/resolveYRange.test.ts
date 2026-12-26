// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest'

let resolveYRange: typeof import('./resolveYRange').resolveYRange

beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
  ;({ resolveYRange } = await import('./resolveYRange'))
})

describe('resolveYRange', () => {
  it('reaches zero for bars on either side of the axis', () => {
    expect(resolveYRange(50, 70, { includeZero: true })[0]).toBe(0)
    expect(resolveYRange(-70, -50, { includeZero: true })[1]).toBe(0)
  })

  it('never returns an inverted range', () => {
    for (const bounds of [{ min: 500 }, { max: 1 }, { min: 9, max: 3 }]) {
      const [lower, upper] = resolveYRange(50, 70, bounds) as [number, number]
      expect(lower).toBeLessThan(upper)
    }
    expect(resolveYRange(50, 70, { min: 500 })[0]).toBe(500)
    expect(resolveYRange(50, 70, { max: 1 })[1]).toBe(1)
  })

  it('has no automatic range without data', () => {
    expect(resolveYRange(null, null, { min: 0 })).toEqual([null, null])
    expect(resolveYRange(null, null, { min: 0, max: 10 })).toEqual([0, 10])
  })
})
