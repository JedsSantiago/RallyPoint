import { expect, it } from 'vitest'
import { manilaToday, manilaNowMinutes, addDays, bookableDates, defaultDate } from '../lib/manila'
const at = (iso: string) => new Date(iso)

it('uses the Manila calendar date, not the device date', () => {
  expect(manilaToday(at('2026-12-09T15:59:00Z'))).toBe('2026-12-09') // 11:59 PM Manila
  expect(manilaToday(at('2026-12-09T16:30:00Z'))).toBe('2026-12-10') // 12:30 AM Manila
  expect(manilaNowMinutes(at('2026-12-09T13:15:00Z'))).toBe(21 * 60 + 15)
})
it('adds days across month and year ends', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})
it('offers 30 bookable dates starting today', () => {
  const d = bookableDates(at('2026-12-09T02:00:00Z'))
  expect(d).toHaveLength(30)
  expect(d[0]).toBe('2026-12-09')
  expect(d[29]).toBe('2027-01-07')
})
it('defaults to tomorrow only when no 1-hour start is left today', () => {
  expect(defaultDate(at('2026-12-09T14:30:00Z'))).toBe('2026-12-09') // 10:30 PM: 11 PM hour left
  expect(defaultDate(at('2026-12-09T15:01:00Z'))).toBe('2026-12-10') // 11:01 PM: none left
})
