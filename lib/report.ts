import { dayBookings, type Booking } from './bookings'
import { CLUB } from './config'
import { formatTime } from './format'
import type { Market } from './market'
import { loadSettings } from './settings'
import type { KV } from './store'

/** What a booking is worth: its price, or the sign-ups for an event. */
export const amount = (b: Booking) => (b.event ? b.event.fee * b.event.players.length : b.priceCentavos)

/** Sales and court use over some days. Blocks count as neither. */
export function report(dates: string[], m: Market, store: KV = globalThis.localStorage) {
  const s = loadSettings(m, store)
  const open = s.courts.filter(c => c.open)
  const list = dates.flatMap(d => s.courts.flatMap(c => dayBookings(d, c.id, m, store))).filter(b => b.kind !== 'block')
  const hours = (bs: Booking[]) => bs.reduce((n, b) => n + (b.end - b.start) / 60, 0)
  const sum = (bs: Booking[]) => bs.reduce((n, b) => n + amount(b), 0)
  const share = (n: number, of: number) => (of ? Math.min(100, Math.round((n / of) * 100)) : 0)
  const courtHours = ((s.closeMinute - s.openMinute) / 60) * dates.length
  const slots = Array.from({ length: (s.closeMinute - s.openMinute) / CLUB.slotMinutes }, (_, i) => s.openMinute + i * CLUB.slotMinutes)
  const total = sum(list)
  const collected = sum(list.filter(b => b.paid))
  return {
    list,
    total,
    collected,
    unpaid: total - collected,
    hours: hours(list),
    occupancy: share(hours(list), courtHours * open.length),
    byCourt: s.courts.map(c => ({ label: c.name, percent: share(hours(list.filter(b => b.courtId === c.id)), courtHours) })),
    byHour: slots.map(t => ({
      label: formatTime(t),
      percent: share(list.filter(b => b.start <= t && b.end > t).length, dates.length * open.length),
    })),
  }
}

// A leading = + - @ would run as a formula in Excel. Phone numbers (+ and digits) are left alone.
const cell = (v: string) => {
  const safe = /^[=+\-@\t\r]/.test(v) && !/^\+\d+$/.test(v) ? "'" + v : v
  return '"' + safe.replaceAll('"', '""') + '"'
}

/** Bookings as CSV text that opens in Excel. */
export function toCsv(list: Booking[], courtName: (id: string) => string): string {
  const head = ['Reference', 'Date', 'Court', 'Start', 'End', 'Name', 'Mobile', 'Email', 'Source', 'Amount', 'Payment', 'Checked in']
  const rows = list.map(b => [
    b.id, b.date, courtName(b.courtId), formatTime(b.start), formatTime(b.end), b.guest.name, b.guest.mobile, b.guest.email,
    b.event ? 'Event' : (b.source ?? 'Website'), (amount(b) / 100).toFixed(2), b.paid ? 'Paid' : 'Unpaid', b.checkedIn ? 'Yes' : 'No',
  ])
  return '﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n') // the BOM makes Excel read it as UTF-8
}
