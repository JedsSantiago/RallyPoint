import { CLUB } from './config'
import type { Guest } from './guest'
import { bookableDates, clubNowMinutes, clubToday } from './clock'
import { PH, type Market } from './market'
import { overlaps, priceCentavos, type Range } from './slots'

export type Booking = Range & { id: string; courtId: string; date: string; guest: Guest; priceCentavos: number; createdAt: string }
export type KV = Pick<Storage, 'getItem' | 'setItem'>

const KEY = 'pb-poc-bookings'

// ponytail: fake schedule for the demo; replace with a Supabase query behind takenRanges()
const hash = (s: string) => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) } return h >>> 0 }

/** Deterministic fake bookings so the demo always shows a believable, stable schedule. */
export function seedTaken(date: string, courtId: string): Range[] {
  const out: Range[] = []
  for (let s = CLUB.openMinute; s + CLUB.slotMinutes <= CLUB.closeMinute; s += CLUB.slotMinutes) {
    if (hash(`${date}|${courtId}|${s}`) % 100 < 30) out.push({ start: s, end: s + CLUB.slotMinutes })
  }
  return out
}

function readSaved(store: KV): Booking[] {
  try {
    const v = JSON.parse(store.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return [] // corrupt storage: treat as no saved bookings rather than breaking the page
  }
}

/** Everything taken on one court and day: the seed plus bookings saved in this browser. */
export function takenRanges(date: string, courtId: string, store: KV = globalThis.localStorage): Range[] {
  const saved = readSaved(store)
    .filter(b => b.date === date && b.courtId === courtId)
    .map(b => ({ start: b.start, end: b.end }))
  return [...seedTaken(date, courtId), ...saved]
}

// Works on plain-http LAN addresses too (randomUUID needs a secure context).
const newId = () => 'PB-' + Array.from(crypto.getRandomValues(new Uint8Array(3)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase()

// ponytail: overlap check in the browser; the real build enforces it with a Postgres exclusion constraint
export function saveBooking(
  input: Range & { courtId: string; date: string; guest: Guest },
  store: KV = globalThis.localStorage,
  now: Date = new Date(),
  m: Market = PH,
): { ok: true; booking: Booking } | { ok: false; error: 'taken' | 'invalid' } {
  const { courtId, date, start, end, guest } = input
  const valid =
    CLUB.courts.some(c => c.id === courtId) &&
    bookableDates(now, m).includes(date) &&
    (date !== clubToday(now, m) || start >= clubNowMinutes(now, m)) && // no hours that already started

    (start - CLUB.openMinute) % CLUB.slotMinutes === 0 &&
    start >= CLUB.openMinute &&
    end <= CLUB.closeMinute &&
    end - start >= CLUB.minMinutes &&
    (end - start) % CLUB.slotMinutes === 0
  if (!valid) return { ok: false, error: 'invalid' }
  if (takenRanges(date, courtId, store).some(t => overlaps(t, { start, end }))) return { ok: false, error: 'taken' }

  const booking: Booking = {
    id: newId(), courtId, date, start, end, guest,
    priceCentavos: priceCentavos(end - start, m), // computed here, never taken from the caller
    createdAt: new Date().toISOString(),
  }
  store.setItem(KEY, JSON.stringify([...readSaved(store), booking]))
  return { ok: true, booking }
}

export function getBooking(id: string, store: KV = globalThis.localStorage): Booking | null {
  return readSaved(store).find(b => b.id === id) ?? null
}
