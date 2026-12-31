import { describe, expect, it } from 'vitest'
import { filterHiddenIds, updateHiddenIds } from '../../core/utils/visibility'

const slices = [
  { id: 'api', label: 'API', value: 60, color: '#00f' },
  { id: 'worker', label: 'Worker', value: 40, color: '#0f0' },
]

describe('pie visibility helpers', () => {
  it('preserves hidden identity across reorder', () => {
    expect(filterHiddenIds([...slices].reverse(), ['api'])).toEqual(['api'])
  })

  it('ignores removed and duplicate identities', () => {
    expect(filterHiddenIds(slices, ['api', 'removed', 'api'])).toEqual(['api'])
  })

  it('updates visibility without mutating the input', () => {
    const hidden = ['api']
    expect(updateHiddenIds(hidden, 'worker', false)).toEqual(['api', 'worker'])
    expect(updateHiddenIds(hidden, 'api', true)).toEqual([])
    expect(hidden).toEqual(['api'])
  })
})
