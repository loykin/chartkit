const CANVAS_TOKENS = [
  '--chartkit-background',
  '--chartkit-foreground',
  '--chartkit-muted-foreground',
  '--chartkit-grid',
  '--chartkit-axis',
]

const listeners = new Set<() => void>()
let version = 0
let signature = ''
let frame: number | null = null
let stopObserving: (() => void) | null = null

function readSignature(): string {
  const style = getComputedStyle(document.documentElement)
  return CANVAS_TOKENS.map(token => style.getPropertyValue(token).trim()).join('|')
}

function check() {
  frame = null
  const next = readSignature()
  if (next === signature) return
  signature = next
  version++
  listeners.forEach(listener => listener())
}

function schedule() {
  if (frame === null) frame = requestAnimationFrame(check)
}

function startObserving(): () => void {
  const next = readSignature()
  if (signature && next !== signature) version++
  signature = next

  const observer = new MutationObserver(schedule)
  // Covers class, data-theme, and inline-style theme switches.
  observer.observe(document.documentElement, { attributes: true })
  // Covers injected or replaced stylesheets; `load` fires once a <link> has applied.
  observer.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true })
  document.head.addEventListener('load', schedule, true)
  const media = window.matchMedia?.('(prefers-color-scheme: dark)')
  media?.addEventListener('change', schedule)

  return () => {
    observer.disconnect()
    document.head.removeEventListener('load', schedule, true)
    media?.removeEventListener('change', schedule)
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
  }
}

/** Notify when a resolved theme token used by canvas drawing changes. Charts share one observer. */
export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener)
  stopObserving ??= startObserving()
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    stopObserving?.()
    stopObserving = null
  }
}

export function getThemeVersion(): number {
  return version
}
