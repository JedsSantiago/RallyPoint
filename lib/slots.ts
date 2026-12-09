import { CLUB } from './config'

/** Minutes from Manila midnight; end is exclusive. */
export type Range = { start: number; end: number }
/** What is already taken on one court and day. nowMinute is null when the day isn't today. */
export type Avail = { taken: Range[]; nowMinute: number | null }
export type RowStatus = 'past' | 'booked' | 'selected' | 'free'
export type Row = { start: number; end: number; status: RowStatus }

/** Allowed booking lengths in minutes: [60, 120, 180]. */
export function durationOptions(): number[] {
  const out: number[] = []
  for (let m = CLUB.minMinutes; m <= CLUB.maxMinutes; m += CLUB.slotMinutes) out.push(m)
  return out
}

export const overlaps = (a: Range, b: Range): boolean => a.start < b.end && b.start < a.end

const slotAt = (start: number): Range => ({ start, end: start + CLUB.slotMinutes })

const isFree = (r: Range, { taken, nowMinute }: Avail): boolean =>
  r.start >= CLUB.openMinute &&
  r.end <= CLUB.closeMinute &&
  (nowMinute === null || r.start >= nowMinute) &&
  !taken.some(t => overlaps(r, t))

/** One row per slot from opening to closing, with its status for the timetable. */
export function timetableRows({ taken, nowMinute, selection }: Avail & { selection: Range | null }): Row[] {
  const rows: Row[] = []
  for (let s = CLUB.openMinute; s + CLUB.slotMinutes <= CLUB.closeMinute; s += CLUB.slotMinutes) {
    const r = slotAt(s)
    const status: RowStatus =
      nowMinute !== null && s < nowMinute ? 'past'
      : taken.some(t => overlaps(r, t)) ? 'booked'
      : selection && overlaps(r, selection) ? 'selected'
      : 'free'
    rows.push({ ...r, status })
  }
  return rows
}

/**
 * What the selection becomes when the player taps the hour starting at hourStart:
 * first tap picks that hour; a later tap stretches to it (if the stretch is free and ≤ max length),
 * otherwise starts over there; tapping a selected hour clears; booked/past taps change nothing.
 */
export function tapHour(selection: Range | null, hourStart: number, a: Avail): Range | null {
  const tapped = slotAt(hourStart)
  if (!isFree(tapped, a)) return selection
  if (selection && overlaps(tapped, selection)) return null
  if (selection) {
    const stretched = { start: Math.min(selection.start, tapped.start), end: Math.max(selection.end, tapped.end) }
    if (stretched.end - stretched.start <= CLUB.maxMinutes && isFree(stretched, a)) return stretched
  }
  return tapped
}

/** Keep the selection only while it is still free (after a date or court change). */
export const reconcileSelection = (selection: Range | null, a: Avail): Range | null =>
  selection && isFree(selection, a) ? selection : null

/** Flat rate × length. Integer centavos. */
export const priceCentavos = (minutes: number): number => (CLUB.rateCentavosPerHour * minutes) / 60
