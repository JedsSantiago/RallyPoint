import { expect, it } from 'vitest'
import { seedTaken, takenRanges, saveBooking, getBooking } from '../lib/bookings'
import { bookableDates } from '../lib/clock'
import { CLUB } from '../lib/config'
import { US } from '../lib/market'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
const guest = { name: 'Ana Cruz', mobile: '+639171234567', email: 'ana@example.com' }
const date = '2026-12-15'
const NOW = new Date('2026-12-09T02:00:00Z') // 10:00 AM Manila, Dec 9: keeps these tests independent of the real date

it('seeds the same fake bookings every time, inside hours, one slot each', () => {
  expect(seedTaken(date, 'c1')).toEqual(seedTaken(date, 'c1'))
  for (const r of seedTaken(date, 'c1')) {
    expect(r.start).toBeGreaterThanOrEqual(480); expect(r.end).toBeLessThanOrEqual(1440); expect(r.end - r.start).toBe(60)
  }
})
it('seeds a believable 15–45% of hours as booked', () => {
  const dates = bookableDates(new Date('2026-12-09T02:00:00Z'))
  const booked = dates.flatMap(d => CLUB.courts.flatMap(c => seedTaken(d, c.id))).length
  const ratio = booked / (dates.length * CLUB.courts.length * 16)
  expect(ratio).toBeGreaterThan(0.15); expect(ratio).toBeLessThan(0.45)
})
it('saves a booking, prices it, and makes the range taken', () => {
  const s = mem()
  const free = Array.from({ length: 15 }, (_, i) => 480 + i * 60).find(t => !seedTaken(date, 'c2').some(r => r.start === t || r.start === t + 60))!
  const res = saveBooking({ courtId: 'c2', date, start: free, end: free + 120, guest }, s, NOW)
  if (!res.ok) throw new Error(res.error)
  expect(res.booking.id).toMatch(/^PB-[0-9A-F]{6}$/)
  expect(res.booking.priceCentavos).toBe(120000)
  expect(getBooking(res.booking.id, s)).toEqual(res.booking)
  expect(takenRanges(date, 'c2', s)).toContainEqual({ start: free, end: free + 120 })
  expect(saveBooking({ courtId: 'c2', date, start: free + 60, end: free + 120, guest }, s, NOW)).toEqual({ ok: false, error: 'taken' })
})
it('refuses ranges that clash with seeded bookings', () => {
  const d = bookableDates(new Date('2026-12-09T02:00:00Z')).find(x => seedTaken(x, 'c1').length > 0)!
  const r = seedTaken(d, 'c1')[0]
  expect(saveBooking({ courtId: 'c1', date: d, ...r, guest }, mem(), NOW)).toEqual({ ok: false, error: 'taken' })
})
it('refuses invalid ranges and courts', () => {
  const s = mem()
  expect(saveBooking({ courtId: 'c1', date, start: 420, end: 480, guest }, s, NOW)).toEqual({ ok: false, error: 'invalid' })   // before open
  expect(saveBooking({ courtId: 'c1', date, start: 1380, end: 1500, guest }, s, NOW)).toEqual({ ok: false, error: 'invalid' }) // past midnight
  expect(saveBooking({ courtId: 'c1', date, start: 480, end: 510, guest }, s, NOW)).toEqual({ ok: false, error: 'invalid' })   // half an hour
  expect(saveBooking({ courtId: 'c1', date, start: 540, end: 540, guest }, s, NOW)).toEqual({ ok: false, error: 'invalid' })   // empty
  expect(saveBooking({ courtId: 'c9', date, start: 480, end: 540, guest }, s, NOW)).toEqual({ ok: false, error: 'invalid' })
})
it('accepts bookings longer than 3 hours', () => {
  const [d, c] = bookableDates(NOW).slice(1).flatMap(x => CLUB.courts.map(k => [x, k.id] as const)).find(([x, k]) => !seedTaken(x, k).some(r => r.start < 780))!
  const res = saveBooking({ courtId: c, date: d, start: 480, end: 780, guest }, mem(), NOW) // 8 AM–1 PM, 5 hrs
  if (!res.ok) throw new Error(res.error)
  expect(res.booking.priceCentavos).toBe(300000)
})
it('prices US bookings in cents', () => {
  const now = new Date()
  const d = bookableDates(now, US)[1]
  const start = Array.from({ length: 16 }, (_, i) => 480 + i * 60).find(t => !seedTaken(d, 'c1').some(r => r.start === t))!
  const res = saveBooking({ courtId: 'c1', date: d, start, end: start + 60, guest }, mem(), now, US)
  expect(res.ok && res.booking.priceCentavos).toBe(3500)
})
it('survives corrupt storage', () => {
  const s = mem(); s.setItem('pb-poc-bookings', 'not json')
  expect(takenRanges(date, 'c1', s)).toEqual(seedTaken(date, 'c1'))
})
it('refuses hours that already started and dates outside the 30-day window', () => {
  const now = new Date('2026-12-15T05:30:00Z') // 1:30 PM Manila, Dec 15
  const book = (d: string, start: number) => saveBooking({ courtId: 'c1', date: d, start, end: start + 60, guest }, mem(), now)
  expect(book('2026-12-15', 720)).toEqual({ ok: false, error: 'invalid' })  // 12 PM today: already started
  expect(book('2026-12-14', 1380)).toEqual({ ok: false, error: 'invalid' }) // yesterday
  expect(book('2027-01-14', 1380)).toEqual({ ok: false, error: 'invalid' }) // 31st day: outside the window
  const later = Array.from({ length: 10 }, (_, i) => 840 + i * 60).find(t => !seedTaken('2026-12-15', 'c1').some(r => r.start === t))!
  expect(book('2026-12-15', later).ok).toBe(true)                            // a later hour today is fine
})
