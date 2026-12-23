import { CLUB } from './config'
import type { Guest } from './guest'
import { bookableDates, clubNowMinutes, clubToday } from './clock'
import { PH, type Market } from './market'
import { defaultSettings, loadSettings, priceFor, SETTINGS_KEY, type Discount } from './settings'
import { overlaps, type Range } from './slots'
import { read, write, type KV } from './store'

export type Booking = Range & {
  id: string
  courtId: string
  date: string
  guest: Guest // for a block or an event, guest.name is the reason or the event's name
  priceCentavos: number
  createdAt: string
  kind?: 'block' | 'event' // undefined = a normal booking
  source?: string // how it reached the club; undefined = the website
  paid?: boolean
  checkedIn?: boolean
  event?: { spots: number; fee: number; players: string[] }
  seed?: string // set on sample bookings that nobody has changed yet
}
type Slot = Range & { courtId: string; date: string }
type Problem = 'taken' | 'invalid'
type Result = { ok: true; booking: Booking } | { ok: false; error: Problem }

const KEY = 'pb-poc-bookings'
const REPLACED = 'pb-poc-replaced' // sample bookings that staff changed, moved or cancelled

// ponytail: fake schedule for the demo; replace with a Supabase query behind dayBookings()
const hash = (s: string) => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) } return h >>> 0 }

const EVENT = { courtId: 'c4', start: 480, end: 660 } // sample open play, Saturdays 8–11 AM

/** Deterministic fake bookings so the demo always shows a believable, stable schedule. */
export function seedTaken(date: string, courtId: string): Range[] {
  if (!CLUB.courts.some(c => c.id === courtId)) return [] // courts added in the admin demo start empty
  const eventDay = courtId === EVENT.courtId && new Date(`${date}T00:00:00Z`).getUTCDay() === 6
  const out: Range[] = eventDay ? [{ start: EVENT.start, end: EVENT.end }] : []
  for (let s: number = eventDay ? EVENT.end : CLUB.openMinute; s + CLUB.slotMinutes <= CLUB.closeMinute; s += CLUB.slotMinutes) {
    if (hash(`${date}|${courtId}|${s}`) % 100 < 30) out.push({ start: s, end: s + CLUB.slotMinutes })
  }
  return out
}

const NAMES = {
  PH: ['Ana Cruz', 'Ben Reyes', 'Carla Santos', 'Dino Garcia', 'Ella Mendoza', 'Francis Lim', 'Grace Tan', 'Hector Bautista', 'Ivy Navarro', 'Jomar Aquino', 'Karen Flores', 'Leo Pascual'],
  US: ['Amy Carter', 'Brian Hall', 'Chloe Evans', 'David Price', 'Emma Ward', 'Frank Cole', 'Gina Lopez', 'Henry Shaw', 'Iris Bell', 'Jake Moore', 'Kelly Dunn', 'Luis Ortiz'],
}
/** How a booking added by staff can reach the club. */
export const sources = (m: Market) => ['Walk-in', m.phone === 'PH' ? 'Messenger' : 'Text', 'Phone']

/** Gives a sample slot a made-up player, so the admin page has something to show. */
function seedBooking(date: string, courtId: string, r: Range, m: Market, now: Date): Booking {
  const seed = `${date}|${courtId}|${r.start}`
  let h = hash(seed) // similar seeds give similar hashes, so mix the bits before picking names
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  h = (h ^ (h >>> 16)) >>> 0
  const today = clubToday(now, m)
  const started = date < today || (date === today && r.start <= clubNowMinutes(now, m))
  const base = { id: 'PB-' + (h >>> 8).toString(16).padStart(6, '0').toUpperCase(), seed, courtId, date, ...r, createdAt: '' }
  const names = NAMES[m.phone]
  if (r.end - r.start > CLUB.slotMinutes) {
    const event = { spots: 16, fee: m.currency === 'PHP' ? 25_000 : 1_000, players: names.slice(0, 6 + (h % 6)) }
    return { ...base, kind: 'event', guest: { name: 'Saturday open play', mobile: '', email: '' }, priceCentavos: 0, event, paid: started }
  }
  const name = names[(h >>> 12) % names.length]
  const n = String((h >>> 4) % 100).padStart(2, '0')
  return {
    ...base,
    guest: { name, mobile: (m.phone === 'PH' ? '+6391700000' : '+121255501') + n, email: name.split(' ')[0].toLowerCase() + '@example.com' },
    priceCentavos: priceFor(r, defaultSettings(m)), // a rate change doesn't rewrite what earlier players agreed to pay
    source: (h >>> 6) % 4 ? undefined : sources(m)[(h >>> 10) % 3],
    paid: started || (h >>> 14) % 3 > 0,
    checkedIn: started,
  }
}

const readSaved = (store: KV, m: Market) => read<Booking[]>(store, KEY + m.base, [])
const readReplaced = (store: KV, m: Market) => read<string[]>(store, REPLACED + m.base, [])

/** Every booking, block and event on one court and day, earliest first. */
export function dayBookings(date: string, courtId: string, m: Market = PH, store: KV = globalThis.localStorage, now: Date = new Date()): Booking[] {
  const replaced = readReplaced(store, m)
  const { openMinute, closeMinute } = loadSettings(m, store)
  return [
    ...seedTaken(date, courtId)
      .filter(r => r.start >= openMinute && r.end <= closeMinute && !replaced.includes(`${date}|${courtId}|${r.start}`))
      .map(r => seedBooking(date, courtId, r, m, now)),
    ...readSaved(store, m).filter(b => b.date === date && b.courtId === courtId),
  ].sort((a, b) => a.start - b.start)
}

/** The blocked date covering this court and day, if any. */
export const blockedDay = (date: string, courtId: string, m: Market = PH, store: KV = globalThis.localStorage) =>
  loadSettings(m, store).blocked.find(b => b.date === date && (b.courtId === 'all' || b.courtId === courtId))

/** Everything taken on one court and day: bookings, blocks and events, or the whole day if the date is blocked. */
export function takenRanges(date: string, courtId: string, store: KV = globalThis.localStorage, m: Market = PH): Range[] {
  const wholeDay = blockedDay(date, courtId, m, store) ? [{ start: 0, end: 1440 }] : []
  return [...wholeDay, ...dayBookings(date, courtId, m, store).map(b => ({ start: b.start, end: b.end }))]
}

/** Why a slot can't be booked, or null if it can. Staff may still use the hour that is running now. */
function problem(slot: Slot, store: KV, now: Date, m: Market, staff: boolean, movingId?: string): Problem | null {
  const { courtId, date, start, end } = slot
  const s = loadSettings(m, store)
  const valid =
    s.courts.some(c => c.id === courtId && c.open) &&
    bookableDates(now, m).includes(date) &&
    (date !== clubToday(now, m) || (staff ? end > clubNowMinutes(now, m) : start >= clubNowMinutes(now, m))) && // no hours that already started
    (start - s.openMinute) % CLUB.slotMinutes === 0 &&
    start >= s.openMinute &&
    end <= s.closeMinute &&
    end - start >= CLUB.minMinutes &&
    (end - start) % CLUB.slotMinutes === 0
  if (!valid) return 'invalid'
  if (blockedDay(date, courtId, m, store)) return 'taken'
  return dayBookings(date, courtId, m, store).some(b => b.id !== movingId && overlaps(b, slot)) ? 'taken' : null
}

/** Whether staff could put a booking here; pass the booking's id when moving it, so it doesn't clash with itself. */
export const canPlace = (slot: Slot, m: Market = PH, now: Date = new Date(), movingId?: string, store: KV = globalThis.localStorage) =>
  problem(slot, store, now, m, true, movingId) === null

// Works on plain-http LAN addresses too (randomUUID needs a secure context).
export const newId = () => 'PB-' + Array.from(crypto.getRandomValues(new Uint8Array(3)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase()

// ponytail: overlap check in the browser; the real build enforces it with a Postgres exclusion constraint
/** A player's booking from the website. */
export function saveBooking(input: Slot & { guest: Guest }, store: KV = globalThis.localStorage, now: Date = new Date(), m: Market = PH): Result {
  const { courtId, date, start, end, guest } = input
  const error = problem(input, store, now, m, false)
  if (error) return { ok: false, error }
  const booking: Booking = {
    id: newId(), courtId, date, start, end, guest,
    priceCentavos: priceFor(input, loadSettings(m, store)), // computed here, never taken from the caller
    createdAt: new Date().toISOString(),
  }
  write(store, KEY + m.base, [...readSaved(store, m), booking], false) // no refresh here: the player is leaving for the confirmation
  return { ok: true, booking }
}

export type StaffEntry = Slot & Pick<Booking, 'guest' | 'kind' | 'source' | 'paid' | 'event'> & { discount?: Discount }

/** A booking, block or event added by staff. */
export function staffAdd(input: StaffEntry, m: Market = PH, store: KV = globalThis.localStorage, now: Date = new Date()): Result {
  const error = problem(input, store, now, m, true)
  if (error) return { ok: false, error }
  const { discount, ...entry } = input
  const booking: Booking = {
    ...entry, id: newId(), createdAt: new Date().toISOString(),
    priceCentavos: input.kind ? 0 : priceFor(input, loadSettings(m, store), discount),
  }
  write(store, KEY + m.base, [...readSaved(store, m), booking], true)
  return { ok: true, booking }
}

/** Change a booking; null removes it. A sample booking is copied into storage the first time it changes. */
export function updateBooking(b: Booking, patch: Partial<Booking> | null, m: Market = PH, store: KV = globalThis.localStorage) {
  const all = readSaved(store, m)
  if (b.seed) {
    write(store, REPLACED + m.base, [...readReplaced(store, m), b.seed], false)
    write(store, KEY + m.base, patch ? [...all, { ...b, ...patch, seed: undefined }] : all, true)
  } else {
    write(store, KEY + m.base, patch ? all.map(x => (x.id === b.id ? { ...x, ...patch } : x)) : all.filter(x => x.id !== b.id), true)
  }
}

/** Move a booking to a free slot of the same length. The price stays as agreed. Returns what went wrong, or null. */
export function moveBooking(b: Booking, to: { courtId: string; date: string; start: number }, m: Market = PH, store: KV = globalThis.localStorage, now: Date = new Date()): Problem | null {
  const slot = { ...to, end: to.start + b.end - b.start }
  const error = problem(slot, store, now, m, true, b.id)
  if (!error) updateBooking(b, slot, m, store)
  return error
}

export function getBooking(id: string, store: KV = globalThis.localStorage, m: Market = PH): Booking | null {
  return readSaved(store, m).find(b => b.id === id && !b.kind) ?? null
}

/** Clears every change made in this browser: bookings and settings. */
export function resetDemo(m: Market, store: KV = globalThis.localStorage) {
  write(store, KEY + m.base, [], false)
  write(store, REPLACED + m.base, [], false)
  write(store, SETTINGS_KEY + m.base, {}, true)
}
