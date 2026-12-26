import { describe, expect, it } from 'vitest'
import { findDisconnectedRanges, resolveSpanGaps } from './spanGaps'

const times = [0.1, 30, 60.1, 120.9, 181]
const values = [0, null, 1, 2, 0]
const ranges = (maxSeconds: number) =>
  findDisconnectedRanges(times, values, 0, times.length - 1, maxSeconds, time => time)

describe('spanGaps', () => {
  it('connects across nulls up to the limit, inclusive', () => {
    expect(ranges(60)).toEqual([[60.1, 120.9], [120.9, 181]])
    expect(ranges(61)).toEqual([])
  })

  it('leaves boolean handling to uPlot', () => {
    expect(resolveSpanGaps(undefined)).toEqual({ spanGaps: false })
    expect(resolveSpanGaps(true)).toEqual({ spanGaps: true })
    expect(resolveSpanGaps(60).gaps).toBeTypeOf('function')
  })
})
