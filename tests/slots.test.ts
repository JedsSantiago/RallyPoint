import { expect, it } from 'vitest'
import { timetableRows, tapHour, reconcileSelection, priceCentavos } from '../lib/slots'
const sixToSeven = [{ start: 1080, end: 1140 }]
const open = { taken: [], nowMinute: null }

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
it('starts over when the stretch would cross a booking', () => {
  expect(tapHour({ start: 1020, end: 1080 }, 1140, { taken: sixToSeven, nowMinute: null })).toEqual({ start: 1140, end: 1200 })
})
it('stretches past 3 hours, up to the whole day', () => {
  expect(tapHour({ start: 480, end: 540 }, 720, open)).toEqual({ start: 480, end: 780 })   // 8 AM, then 12 PM → 8 AM–1 PM
  expect(tapHour({ start: 480, end: 540 }, 1380, open)).toEqual({ start: 480, end: 1440 }) // 8 AM, then 11 PM → all 16 hours
})
it('tapping the first or last selected hour removes just that hour', () => {
  const twoToSix = { start: 840, end: 1080 }
  expect(tapHour(twoToSix, 1020, open)).toEqual({ start: 840, end: 1020 }) // drop 5 PM → 2–5 PM
  expect(tapHour(twoToSix, 840, open)).toEqual({ start: 900, end: 1080 })  // drop 2 PM → 3–6 PM
  expect(tapHour({ start: 840, end: 900 }, 840, open)).toBeNull()           // the only hour → nothing selected
})
it('tapping a middle hour removes it and the hours between it and the nearer end', () => {
  const twoToEight = { start: 840, end: 1200 }
  expect(tapHour(twoToEight, 1080, open)).toEqual({ start: 840, end: 1080 }) // 6 PM: drops 6–8 PM, keeps 2–6 PM
  expect(tapHour(twoToEight, 900, open)).toEqual({ start: 960, end: 1200 })  // 3 PM: drops 2–4 PM, keeps 4–8 PM
  expect(tapHour({ start: 840, end: 1140 }, 960, open)).toEqual({ start: 840, end: 960 }) // exact middle: keeps the earlier part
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
