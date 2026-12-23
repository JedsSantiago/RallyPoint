import { CLUB } from './config'
import { PH, type Market } from './market'
import type { Range } from './slots'
import { read, write, type KV } from './store'

/** Everything the owner can change in the admin demo. Money is integer centavos (or cents); times are minutes from midnight. */
export type Settings = {
  courts: { id: string; name: string; open: boolean }[]
  openMinute: number
  closeMinute: number
  dayRate: number
  nightRate: number
  nightFrom: number
  memberRate: number
  blocked: { id: string; date: string; courtId: string; reason: string }[] // courtId 'all' = the whole club
  members: { id: string; name: string; plan: string; until: string }[]
  promos: { code: string; percent: number }[]
  staff: { id: string; name: string; role: Role }[]
}
export type Role = 'Owner' | 'Front desk'

export const SETTINGS_KEY = 'pb-poc-settings'

export const defaultSettings = (m: Market = PH): Settings => ({
  courts: CLUB.courts.map(c => ({ ...c, open: true })),
  openMinute: CLUB.openMinute,
  closeMinute: CLUB.closeMinute,
  dayRate: m.rateCentsPerHour,
  nightRate: m.rateCentsPerHour, // same as the day rate until the owner changes it
  nightFrom: 18 * 60,
  memberRate: m.currency === 'PHP' ? 50_000 : 3_000,
  blocked: [],
  members: [
    { id: 'm1', name: m.phone === 'PH' ? 'Marco Villanueva' : 'Marcus Webb', plan: 'Monthly', until: '2027-01-31' },
    { id: 'm2', name: m.phone === 'PH' ? 'Liza Ramos' : 'Linda Ross', plan: '10-hour pack', until: '2027-03-31' },
  ],
  promos: [{ code: 'WELCOME10', percent: 10 }],
  staff: [
    { id: 's1', name: 'Sample owner', role: 'Owner' },
    { id: 's2', name: 'Sample staff', role: 'Front desk' },
  ],
})

export const loadSettings = (m: Market = PH, store: KV = globalThis.localStorage): Settings =>
  ({ ...defaultSettings(m), ...read<Partial<Settings>>(store, SETTINGS_KEY + m.base, {}) })

export const saveSettings = (s: Settings, m: Market = PH, store: KV = globalThis.localStorage) =>
  write(store, SETTINGS_KEY + m.base, s, true)

export type Discount = { member?: boolean; percentOff?: number }

/** Adds up each hour at its own rate (day, night or member), then takes off any promo percentage. */
export function priceFor(r: Range, s: Settings, d: Discount = {}): number {
  let total = 0
  for (let t = r.start; t < r.end; t += CLUB.slotMinutes) {
    const rate = d.member ? s.memberRate : t >= s.nightFrom ? s.nightRate : s.dayRate
    total += (rate * CLUB.slotMinutes) / 60
  }
  return Math.round((total * (100 - (d.percentOff ?? 0))) / 100)
}
