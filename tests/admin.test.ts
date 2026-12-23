import { expect, it } from 'vitest'
import { blockedDay, dayBookings, getBooking, moveBooking, resetDemo, saveBooking, seedTaken, staffAdd, takenRanges, updateBooking } from '../lib/bookings'
import { PH, US } from '../lib/market'
import { amount, report, toCsv } from '../lib/report'
import { defaultSettings, loadSettings, priceFor, saveSettings } from '../lib/settings'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
const guest = { name: 'Ana Cruz', mobile: '+639171234567', email: 'ana@example.com' }
const NOW = new Date('2026-12-09T02:30:00Z') // 10:30 AM Manila
const date = '2026-12-15'
const s0 = defaultSettings()
const freeHour = (d: string, c: string, from = 480) =>
  Array.from({ length: 16 }, (_, i) => 480 + i * 60).find(t => t >= from && !seedTaken(d, c).some(r => r.start < t + 60 && r.end > t))!

it('prices each hour at its own rate, then applies member rates and promos', () => {
  const s = { ...s0, nightRate: 70_000 }
  expect(priceFor({ start: 960, end: 1080 }, s)).toBe(120_000) // 4–6 PM
  expect(priceFor({ start: 1020, end: 1140 }, s)).toBe(130_000) // 5–7 PM crosses into the night rate
  expect(priceFor({ start: 1020, end: 1140 }, s, { member: true })).toBe(100_000)
  expect(priceFor({ start: 960, end: 1080 }, s, { percentOff: 10 })).toBe(108_000)
})
it('new settings reach player bookings: rate, hours, closed courts and blocked dates', () => {
  const s = mem()
  const start = freeHour(date, 'c1')
  const book = () => saveBooking({ courtId: 'c1', date, start, end: start + 60, guest }, s, NOW)
  saveSettings({ ...s0, blocked: [{ id: 'x', date, courtId: 'all', reason: 'Holiday' }] }, PH, s)
  expect(blockedDay(date, 'c1', PH, s)?.reason).toBe('Holiday')
  expect(book()).toEqual({ ok: false, error: 'taken' })
  saveSettings({ ...s0, courts: s0.courts.map(c => ({ ...c, open: c.id !== 'c1' })) }, PH, s)
  expect(book()).toEqual({ ok: false, error: 'invalid' })
  saveSettings({ ...s0, openMinute: start + 60 }, PH, s)
  expect(book()).toEqual({ ok: false, error: 'invalid' })
  saveSettings({ ...s0, dayRate: 80_000, nightRate: 80_000 }, PH, s)
  const r = book()
  expect(r.ok && r.booking.priceCentavos).toBe(80_000)
})
it('staff bookings and blocks stop players from booking the same hour', () => {
  const s = mem()
  const start = freeHour(date, 'c2')
  expect(staffAdd({ courtId: 'c2', date, start, end: start + 60, guest, kind: 'block' }, PH, s, NOW).ok).toBe(true)
  expect(saveBooking({ courtId: 'c2', date, start, end: start + 60, guest }, s, NOW)).toEqual({ ok: false, error: 'taken' })
})
it('staff can book the hour that is running, players cannot', () => {
  const today = '2026-12-09'
  const court = ['c1', 'c2', 'c3', 'c4'].find(c => !seedTaken(today, c).some(r => r.start === 600))!
  const slot = { courtId: court, date: today, start: 600, end: 660, guest } // 10–11 AM, now 10:30
  expect(saveBooking(slot, mem(), NOW)).toEqual({ ok: false, error: 'invalid' })
  expect(staffAdd(slot, PH, mem(), NOW).ok).toBe(true)
  expect(staffAdd({ ...slot, start: 540, end: 600 }, PH, mem(), NOW)).toEqual({ ok: false, error: 'invalid' })
})
it('cancelling a sample booking frees its hour for players', () => {
  const s = mem()
  const b = dayBookings(date, 'c1', PH, s, NOW)[0]
  updateBooking(b, null, PH, s)
  expect(takenRanges(date, 'c1', s)).not.toContainEqual({ start: b.start, end: b.end })
  expect(saveBooking({ courtId: 'c1', date, start: b.start, end: b.end, guest }, s, NOW).ok).toBe(true)
})
it('marking a sample booking paid changes only that booking, once', () => {
  const s = mem()
  const before = dayBookings(date, 'c1', PH, s, NOW)
  updateBooking(before[0], { paid: false }, PH, s)
  updateBooking(dayBookings(date, 'c1', PH, s, NOW)[0], { paid: true, checkedIn: true }, PH, s)
  const after = dayBookings(date, 'c1', PH, s, NOW)
  expect(after).toHaveLength(before.length)
  expect(after[0]).toMatchObject({ id: before[0].id, paid: true, checkedIn: true })
  expect(after.slice(1)).toEqual(before.slice(1))
})
it('moves a booking only to a free slot, keeping its price and reference', () => {
  const s = mem()
  const start = freeHour(date, 'c3')
  const r = saveBooking({ courtId: 'c3', date, start, end: start + 60, guest }, s, NOW)
  if (!r.ok) throw new Error(r.error)
  const taken = seedTaken('2026-12-16', 'c2')[0]
  expect(moveBooking(r.booking, { courtId: 'c2', date: '2026-12-16', start: taken.start }, PH, s, NOW)).toBe('taken')
  const to = { courtId: 'c2', date: '2026-12-16', start: freeHour('2026-12-16', 'c2') }
  expect(moveBooking(r.booking, to, PH, s, NOW)).toBe(null)
  expect(getBooking(r.booking.id, s)).toMatchObject({ ...to, end: to.start + 60, priceCentavos: 60_000 })
  expect(dayBookings(date, 'c3', PH, s, NOW).some(b => b.id === r.booking.id)).toBe(false)
})
it('events hold the court and earn their fee per sign-up', () => {
  const s = mem()
  const [open] = dayBookings('2026-12-12', 'c4', PH, s, NOW) // a Saturday
  expect(open).toMatchObject({ kind: 'event', start: 480, end: 660 })
  expect(amount(open)).toBe(open.event!.players.length * 25_000)
})
it('keeps the peso and dollar demos apart, and resets only the one asked for', () => {
  const s = mem()
  saveSettings({ ...s0, dayRate: 90_000 }, PH, s)
  saveSettings({ ...defaultSettings(US), dayRate: 4_000 }, US, s)
  resetDemo(PH, s)
  expect(loadSettings(PH, s)).toEqual(s0)
  expect(loadSettings(US, s).dayRate).toBe(4_000)
})
it('reports add up and leave blocks out', () => {
  const s = mem()
  const before = report([date], PH, s)
  const start = freeHour(date, 'c1')
  staffAdd({ courtId: 'c1', date, start, end: start + 60, guest, kind: 'block' }, PH, s, NOW)
  expect(report([date], PH, s)).toEqual(before)
  const next = freeHour(date, 'c2')
  staffAdd({ courtId: 'c2', date, start: next, end: next + 60, guest }, PH, s, NOW)
  const after = report([date], PH, s)
  expect(after.total).toBe(before.total + 60_000)
  expect(after.unpaid).toBe(before.unpaid + 60_000)
  expect(after.hours).toBe(before.hours + 1)
})
it('exports CSV without letting a name run as an Excel formula', () => {
  const s = mem()
  const start = freeHour(date, 'c1')
  const r = staffAdd({ courtId: 'c1', date, start, end: start + 60, guest: { ...guest, name: '=HYPERLINK("x")' } }, PH, s, NOW)
  if (!r.ok) throw new Error(r.error)
  const csv = toCsv([r.booking], () => 'Court 1')
  expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
  expect(csv).toContain('"+639171234567"')
  expect(csv).toContain('"600.00","Unpaid"')
})
