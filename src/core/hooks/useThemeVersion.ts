import { useSyncExternalStore } from 'react'
import { getThemeVersion, subscribeTheme } from '../utils/themeObserver'

/**
 * Changes whenever a resolved theme token changes. Canvas output cannot follow
 * CSS variables on its own, so drawing code depends on this value to repaint.
 */
export function useThemeVersion(): number {
  return useSyncExternalStore(subscribeTheme, getThemeVersion, () => 0)
}
