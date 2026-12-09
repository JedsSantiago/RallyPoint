import { expect, it } from 'vitest'
import { durationOptions, timetableRows, tapHour, reconcileSelection, priceCentavos } from '../lib/slots'
const sixToSeven = [{ start: 1080, end: 1140 }]
const open = { taken: [], nowMinute: null }

it('allows 1–3 hour bookings', () => expect(durationOptions()).toEqual([60, 120, 180]))
it('lists one row per hour, 8 AM to 12 AM', () => {
  const rows = timetableRows({ ...open, selection: null })
  expect(rows).toHaveLength(16)
  expect(rows[0]).toEqual({ start: 480, end: 540, status: 'free' })
  expect(rows.at(-1)).toEqual({ start: 1380, end: 1440, status: 'free' })
})
it('marks past, booked and selected rows', () => {
  // now 10:00 AM, 6–7 PM booked, 2–4 PM selected
  const rows = timetableRows({ taken: sixToSeven, nowMinute: 600, selection: { start: 840, end: 960 } })
  expect(rows[0].status).toBe('past')      // 8 AM
  expect(rows[2].status).toBe('free')      // 10 AM
  expect(rows[6].status).toBe('selected')  // 2 PM
  expect(rows[7].status).toBe('selected')  // 3 PM
  expect(rows[8].status).toBe('free')      // 4 PM
  expect(rows[10].status).toBe('booked')   // 6 PM
})
it('first tap selects one hour', () => {
  expect(tapHour(null, 1020, open)).toEqual({ start: 1020, end: 1080 })
})
it('a later tap stretches the selection forward or backward', () => {
  expect(tapHour({ start: 840, end: 900 }, 960, open)).toEqual({ start: 840, end: 1020 }) // 2 PM, then 4 PM → 2–5 PM
  expect(tapHour({ start: 900, end: 960 }, 840, open)).toEqual({ start: 840, end: 960 })  // 3 PM, then 2 PM → 2–4 PM
})
it('starts over when the stretch would cross a booking or exceed 3 hours', () => {
  expect(tapHour({ start: 1020, end: 1080 }, 1140, { taken: sixToSeven, nowMinute: null })).toEqual({ start: 1140, end: 1200 })
  expect(tapHour({ start: 480, end: 540 }, 720, open)).toEqual({ start: 720, end: 780 }) // 8 AM → 12 PM would be 5 hrs
})
it('tapping a selected hour clears the selection', () => {
  expect(tapHour({ start: 840, end: 960 }, 900, open)).toBeNull()
})
it('ignores taps on booked or past hours', () => {
  expect(tapHour({ start: 840, end: 900 }, 1080, { taken: sixToSeven, nowMinute: null })).toEqual({ start: 840, end: 900 })
  expect(tapHour(null, 480, { taken: [], nowMinute: 600 })).toBeNull()
})
it('drops a selection that is no longer free', () => {
  expect(reconcileSelection({ start: 1020, end: 1140 }, { taken: sixToSeven, nowMinute: null })).toBeNull()
  expect(reconcileSelection({ start: 900, end: 1020 }, { taken: sixToSeven, nowMinute: null })).toEqual({ start: 900, end: 1020 })
  expect(reconcileSelection({ start: 540, end: 660 }, { taken: [], nowMinute: 600 })).toBeNull()
  expect(reconcileSelection(null, open)).toBeNull()
})
it('prices from length, in centavos', () => expect(priceCentavos(120)).toBe(120000))
