// @vitest-environment jsdom
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { drawArc, drawText, host, modules, render } from './chartHarness'

const a = { id: 'a', label: 'A', color: '#ff0000', value: 25 }
const b = { id: 'b', label: 'B', color: '#0000ff', value: 75 }

function pointer(type: string, x: number, y = 100) {
  return act(async () => {
    host.querySelector('canvas')!.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }))
  })
}

describe('pie interaction', () => {
  it('hits a full circle with one visible slice and preserves its original index', async () => {
    const hover = vi.fn(), click = vi.fn()
    await render(<modules.PieChart slices={[a, b]} hiddenSliceIds={['a']} innerRadius={0.4}
      onSliceHover={hover} onSliceClick={click} />)
    await pointer('mousemove', 260)
    await pointer('click', 260)
    const expected = expect.objectContaining({ slice: b, sliceIndex: 1, percentage: 100 })
    expect(hover).toHaveBeenLastCalledWith(expected)
    expect(click).toHaveBeenCalledExactlyOnceWith(expected)
    await pointer('mousemove', 200)
    await pointer('click', 200)
    expect(hover).toHaveBeenLastCalledWith(null)
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('uses click coordinates even without a preceding mousemove', async () => {
    const click = vi.fn()
    await render(<modules.PieChart slices={[a, b]} onSliceClick={click} />)
    await pointer('click', 150)
    expect(click).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ slice: b, percentage: 75 }))
  })

  it('clears a hovered tooltip when the visible set shrinks', async () => {
    const hover = vi.fn()
    await render(<modules.PieChart slices={[a, b]} onSliceHover={hover}
      renderTooltip={({ slice }) => <output>{slice.label}</output>} />)
    await pointer('mousemove', 150)
    expect(host.querySelector('output')?.textContent).toBe('B')
    await act(async () => host.querySelectorAll('button')[1].click())
    expect(host.querySelector('output')).toBeNull()
    expect(hover).toHaveBeenLastCalledWith(null)
  })

  it('recalculates visible percentages across reorder and ignores invalid values', async () => {
    const changed = vi.fn()
    const show = (slices: typeof a[]) => render(<modules.PieChart slices={slices}
      onHiddenSliceIdsChange={changed} renderLegend={(items, toggle) => items.map(item =>
        <button key={item.slice.id} onClick={() => toggle(item.sliceIndex)}>{item.slice.label}:{item.percentage}</button>
      )} />)
    const invalid = { ...a, id: 'c', label: 'C', value: -2 }
    await show([a, b, invalid])
    expect(host.textContent).toBe('A:25B:75C:0')
    await act(async () => host.querySelector('button')!.click())
    expect(changed).toHaveBeenLastCalledWith(['a'])
    await show([b, invalid, a])
    expect(host.textContent).toBe('B:100C:0A:0')
  })
})

describe('value panels', () => {
  it('distinguishes missing, zero and negative baselines and removes obsolete sparklines', async () => {
    const { StatChart } = modules
    await render(<StatChart value={-5} previousValue={-10} sparkline={[3, 3]} />)
    expect(host.textContent).toContain('↑50.0%')
    expect(host.querySelector('polyline')?.getAttribute('points')).not.toMatch(/NaN|Infinity/)
    await render(<StatChart value={5} previousValue={0} sparkline={[3]} />)
    expect(host.textContent).toContain('↑+5.0')
    expect(host.querySelector('polyline')).toBeNull()
    await render(<StatChart value={null} previousValue={10} />)
    expect(host.textContent).toBe('—')
  })

  it('applies local formatter overrides without leaking to sibling panels', async () => {
    const { ChartKitProvider, StatChart, BarGaugeChart } = modules
    await render(<ChartKitProvider formatters={{ value: (v, ctx) => ctx.chartType + '/' + v }}>
      <StatChart value={10} formatters={{ value: () => 'local' }} />
      <StatChart value={12} />
      <BarGaugeChart items={[a]} />
    </ChartKitProvider>)
    expect(host.textContent).toBe('localstat/12Abar-gauge/25')
  })

  it('keeps original item identity after reordering, changing orientation and disabling clicks', async () => {
    const { BarGaugeChart } = modules
    const clicked = vi.fn()
    await render(<BarGaugeChart items={[a, b]} onItemClick={clicked} />)
    const first = host.querySelector('button')!
    await render(<BarGaugeChart items={[b, a]} orientation="vertical" onItemClick={clicked} valueDisplay="both" />)
    expect(host.querySelectorAll('button')[1]).toBe(first)
    expect(first.textContent).toContain('25 · 25.0%')
    await act(async () => first.click())
    expect(clicked.mock.calls[0][0]).toBe(a)
    await render(<BarGaugeChart items={[a]} valueDisplay="none" />)
    expect(host.querySelector('button')).toBeNull()
    expect(host.textContent).toBe('A')
  })

  it('clamps gauge arcs while formatting the raw value and preserves threshold order', async () => {
    const thresholds = [{ value: 70, color: 'red' }, { value: 0, color: 'green' }]
    await render(<modules.GaugeChart value={125} unit="ms" thresholds={thresholds}
      formatters={{ value: (v, ctx) => ctx.purpose + '/' + v + ctx.unit }} />)
    expect(drawText.mock.calls.map(([text]) => text)).toEqual(expect.arrayContaining(['label/125ms', 'axis/0ms', 'axis/100ms']))
    expect(thresholds.map(t => t.value)).toEqual([70, 0])
    expect(drawArc.mock.calls.length).toBeGreaterThan(0)
    for (const [, , radius, start, end] of drawArc.mock.calls) {
      expect(radius).toBeGreaterThanOrEqual(0)
      expect(Math.abs(end - start)).toBeLessThanOrEqual(Math.PI * 2)
    }
  })

  it('does not send non-finite angles to canvas for a constant gauge range', async () => {
    await render(<modules.GaugeChart min={5} max={5} value={5} />)
    expect(drawArc.mock.calls.length).toBeGreaterThan(0)
    expect(drawArc.mock.calls.every(args => args.slice(0, 5).every(Number.isFinite))).toBe(true)
  })
})

it('skips gauge drawing in a collapsed container and can draw again after expansion', async () => {
  const thresholds = [{ value: 0, color: 'blue' }]
  await render(<modules.GaugeChart value={1} height="fill" thresholds={thresholds} />)
  const canvas = host.querySelector('canvas')!
  Object.defineProperty(canvas, 'offsetWidth', { configurable: true, value: 0 })
  drawArc.mockClear()
  await render(<modules.GaugeChart value={2} height="fill" thresholds={thresholds} />)
  expect(drawArc).not.toHaveBeenCalled()
  Object.defineProperty(canvas, 'offsetWidth', { configurable: true, value: 300 })
  await render(<modules.GaugeChart value={3} height="fill" thresholds={thresholds} />)
  expect(drawArc).toHaveBeenCalled()
  expect(drawArc.mock.calls.every(([, , radius]) => radius >= 0)).toBe(true)
})

it('updates outside pie labels and multiline center text after hiding slices', async () => {
  const slices = [a, b]
  const show = (hidden: string[]) => render(<modules.PieChart slices={slices} hiddenSliceIds={hidden}
    innerRadius={0.5} labelType="name+percent" labelPosition="outside" centerLabel={'100\nTotal'} />)
  await show([])
  expect(drawText.mock.calls.map(([text]) => text)).toEqual(expect.arrayContaining(['A 25.0%', 'B 75.0%', '100', 'Total']))
  drawText.mockClear()
  await show(['b'])
  expect(drawText.mock.calls.map(([text]) => text)).toContain('A 100.0%')
  expect(drawText.mock.calls.every(([text, x, y]) => !text.startsWith('B') && Number.isFinite(x + y))).toBe(true)
})
