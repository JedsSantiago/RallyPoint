import { CLUB } from './config'
import { PH, type Market } from './market'

// The Philippine club runs on Manila time no matter where the visitor's device thinks it is.
// The US demo uses the visitor's own time zone, so it looks right to an owner in any state.

/** The club's calendar date as "YYYY-MM-DD". */
export const clubToday = (now: Date = new Date(), m: Market = PH): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: m.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)

/** Minutes since the club's midnight. */
export function clubNowMinutes(now: Date = new Date(), m: Market = PH): number {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: m.timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now)
  const get = (type: string) => Number(p.find(x => x.type === type)!.value)
  return get('hour') * 60 + get('minute')
}

/** "2026-12-31" + 1 → "2027-01-01" */
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Today plus the following days, CLUB.bookingWindowDays dates in all. */
export function bookableDates(now: Date = new Date(), m: Market = PH): string[] {
  const today = clubToday(now, m)
  return Array.from({ length: CLUB.bookingWindowDays }, (_, i) => addDays(today, i))
}

/** Today, unless no 1-hour booking can still start today. */
export function defaultDate(now: Date = new Date(), m: Market = PH, closeMinute: number = CLUB.closeMinute): string {
  const today = clubToday(now, m)
  return clubNowMinutes(now, m) <= closeMinute - CLUB.minMinutes ? today : addDays(today, 1)
}
