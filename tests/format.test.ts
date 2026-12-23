import { expect, it } from 'vitest'
import { US } from '../lib/market'
import { formatMoney, formatTime, formatSlot, formatDuration, formatDateLabel, formatLongDate } from '../lib/format'

it('formats pesos from integer centavos', () => {
  expect(formatMoney(60000)).toBe('₱600')
  expect(formatMoney(180000)).toBe('₱1,800')
  expect(formatMoney(3500, US)).toBe('$35')
})
it('formats minutes-from-midnight as 12-hour time, 1440 = midnight', () => {
  expect(formatTime(480)).toBe('8:00 AM')
  expect(formatTime(720)).toBe('12:00 PM')
  expect(formatTime(1410)).toBe('11:30 PM')
  expect(formatTime(1440)).toBe('12:00 AM')
})
it('formats timetable slots compactly, and durations', () => {
  expect(formatSlot(480, 540)).toBe('8:00 – 9:00 AM')          // same AM/PM: show it once
  expect(formatSlot(660, 720)).toBe('11:00 AM – 12:00 PM')     // crosses noon
  expect(formatSlot(1380, 1440)).toBe('11:00 PM – 12:00 AM')   // crosses midnight
  expect(formatSlot(1080, 1200)).toBe('6:00 – 8:00 PM')
  expect(formatDuration(60)).toBe('1 hr')
  expect(formatDuration(120)).toBe('2 hrs')
  expect(formatDuration(90)).toBe('1.5 hrs')
})
it('labels dates relative to Manila today', () => {
  expect(formatDateLabel('2026-12-09', '2026-12-09')).toEqual({ day: 'Today', date: 'Dec 9' })
  expect(formatDateLabel('2026-12-10', '2026-12-09')).toEqual({ day: 'Tomorrow', date: 'Dec 10' })
  expect(formatDateLabel('2026-12-11', '2026-12-09')).toEqual({ day: 'Fri', date: 'Dec 11' })
  expect(formatLongDate('2026-12-11')).toBe('Friday, Dec 11')
})
it('formats a short date for the booking summary bar', async () => {
  const { formatShortDate } = await import('../lib/format')
  expect(formatShortDate('2026-12-11')).toBe('Fri, Dec 11')
  expect(formatShortDate('2027-01-01')).toBe('Fri, Jan 1')
})
