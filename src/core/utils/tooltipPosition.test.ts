import { describe, expect, it } from 'vitest'
import { resolveTooltipPosition } from './tooltipPosition'

const place = (x: number, y: number, size = { width: 100, height: 50 }) =>
  resolveTooltipPosition({ x, y, ...size, boundsWidth: 400, boundsHeight: 200 })

describe('resolveTooltipPosition', () => {
  it('sits right of the cursor when it fits', () => {
    expect(place(50, 80)).toEqual({ left: 62, top: 72 })
  })

  it('flips left at the right edge', () => {
    expect(place(380, 80).left).toBe(268)
  })

  it('stays inside the top and bottom edges', () => {
    expect(place(50, 2).top).toBe(0)
    expect(place(50, 195).top).toBe(150)
  })

  it('stays inside when neither side fits, and starts at the origin when larger than the bounds', () => {
    expect(place(200, 80, { width: 300, height: 50 }).left).toBe(100)
    expect(place(200, 80, { width: 500, height: 300 })).toEqual({ left: 0, top: 0 })
  })
})
