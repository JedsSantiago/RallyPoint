import { CLUB } from './config'

// The club runs on Manila time no matter where the visitor's device thinks it is.
const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** Manila calendar date as "YYYY-MM-DD". */
export const manilaToday = (now: Date = new Date()): string => dateFmt.format(now)

/** Minutes since Manila midnight. */
export function manilaNowMinutes(now: Date = new Date()): number {
  const p = timeFmt.formatToParts(now)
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
export function bookableDates(now: Date = new Date()): string[] {
  const today = manilaToday(now)
  return Array.from({ length: CLUB.bookingWindowDays }, (_, i) => addDays(today, i))
}

/** Today, unless no 1-hour booking can still start today. */
export function defaultDate(now: Date = new Date()): string {
  const today = manilaToday(now)
  return manilaNowMinutes(now) <= CLUB.closeMinute - CLUB.minMinutes ? today : addDays(today, 1)
}
