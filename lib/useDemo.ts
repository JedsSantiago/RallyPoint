import { useSyncExternalStore } from 'react'
import type { Market } from './market'
import { defaultSettings, loadSettings, type Settings } from './settings'

// Next keeps pages alive (hidden) between visits; React re-reads this when the page is shown again, every 15s while
// visible, and whenever the demo's saved data changes here or in another tab.
const subscribe = (tick: () => void) => {
  const t = setInterval(tick, 15_000)
  window.addEventListener('storage', tick)
  return () => {
    clearInterval(t)
    window.removeEventListener('storage', tick)
  }
}
const KEYS = ['pb-poc-bookings', 'pb-poc-replaced', 'pb-poc-settings']

/** The clock (whole minutes since 1970) and the club's settings. minute is 0 on the server and during hydration. */
export function useDemo(m: Market): { minute: number; s: Settings } {
  const snap = useSyncExternalStore(
    subscribe,
    () => [Math.floor(Date.now() / 60_000), ...KEYS.map(k => localStorage.getItem(k + m.base))].join('|'),
    () => '0',
  )
  const minute = parseInt(snap)
  return { minute, s: minute ? loadSettings(m) : defaultSettings(m) }
}
