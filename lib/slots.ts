import { CLUB } from './config'
import { PH, type Market } from './market'

/** Minutes from midnight; end is exclusive. */
export type Range = { start: number; end: number }
/** What is already taken on one court and day. nowMinute is null when the day isn't today. */
export type Avail = { taken: Range[]; nowMinute: number | null }
export type RowStatus = 'past' | 'booked' | 'selected' | 'free'
export type Row = { start: number; end: number; status: RowStatus }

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
 * first tap picks that hour; a later tap stretches to it (if the stretch is free), otherwise starts over there;
 * tapping a selected hour removes it; booked/past taps change nothing.
 */
export function tapHour(selection: Range | null, hourStart: number, a: Avail): Range | null {
  const tapped = slotAt(hourStart)
  if (!isFree(tapped, a)) return selection
  if (selection && overlaps(tapped, selection)) {
    // A booking is one unbroken block, so a middle hour also takes the hours between it and the nearer end (ties keep the earlier part).
    const before = tapped.start - selection.start
    const after = selection.end - tapped.end
    if (before === 0 && after === 0) return null
    return after <= before ? { start: selection.start, end: tapped.start } : { start: tapped.end, end: selection.end }
  }
  if (selection) {
    const stretched = { start: Math.min(selection.start, tapped.start), end: Math.max(selection.end, tapped.end) }
    if (isFree(stretched, a)) return stretched
  }
  return tapped
}

/** Keep the selection only while it is still free (after a date or court change). */
export const reconcileSelection = (selection: Range | null, a: Avail): Range | null =>
  selection && isFree(selection, a) ? selection : null

/** Flat rate × length. Integer centavos (or cents). */
export const priceCentavos = (minutes: number, m: Market = PH): number => (m.rateCentsPerHour * minutes) / 60
