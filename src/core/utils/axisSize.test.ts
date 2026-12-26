import { beforeAll, describe, expect, it, vi } from 'vitest'
import type uPlot from 'uplot'
import { makeAxisSize, makeLineAxisSize } from './axisSize'

const chart = (width = 600) => ({
  width,
  axes: [{}, { font: ['24px sans-serif', 24, 12], ticks: { size: 10 }, gap: 5, _size: 77 }],
  ctx: { save() {}, restore() {}, measureText: (text: string) => ({ width: text.length * 20 }) },
}) as unknown as uPlot
const size = (values: string[], cycle = 1, width?: number) =>
  (makeAxisSize(54) as (u: uPlot, values: string[], axis: number, cycle: number) => number)(chart(width), values, 1, cycle)

describe('makeAxisSize', () => {
  beforeAll(() => { vi.stubGlobal('devicePixelRatio', 2) })

  it('keeps the minimum when labels fit', () => {
    expect(size(['10', '20'])).toBe(54)
  })

  it('grows for the longest line, up to half the chart', () => {
    expect(size(['10', '1234567890'])).toBe(115)
    expect(size(['12345\n67890'])).toBe(65)
    expect(size(['1234567890'], 1, 200)).toBe(100)
  })

  it('stops changing after the first correction', () => {
    expect(size(['1234567890'], 2)).toBe(77)
  })
})

describe('makeLineAxisSize', () => {
  it('follows the number of label lines', () => {
    const height = (values: string[] | null) =>
      (makeLineAxisSize() as (u: uPlot, values: string[] | null) => number)(chart(), values)
    expect(height(null)).toBe(24)
    expect(height(['07:00', '07:10'])).toBe(24)
    expect(height(['07:00\nDec 26', '07:10'])).toBe(42)
  })
})
