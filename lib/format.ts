import { PH, type Market } from './market'

/** 60000 → "₱600"; with the US market, 3500 → "$35". Shows cents only when there are some. */
export const formatMoney = (cents: number, m: Market = PH): string =>
  new Intl.NumberFormat(m.locale, { style: 'currency', currency: m.currency, minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100)

/** "₱600", or "₱600–₱700" when the day and night rates differ. */
export const formatRate = (s: { dayRate: number; nightRate: number }, m: Market = PH): string =>
  [...new Set([s.dayRate, s.nightRate])].sort((a, b) => a - b).map(r => formatMoney(r, m)).join('–')

const parts = (minute: number) => {
  const m = minute % 1440
  const h = Math.floor(m / 60)
  return { hm: `${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`, period: h < 12 ? 'AM' : 'PM' }
}

/** Minutes from midnight → "8:00 AM". 1440 is midnight, "12:00 AM". */
export function formatTime(minute: number): string {
  const { hm, period } = parts(minute)
  return `${hm} ${period}`
}

/** "8:00 – 9:00 AM"; shows AM/PM twice only when the ends differ. */
export function formatSlot(start: number, end: number): string {
  const a = parts(start)
  return a.period === parts(end).period ? `${a.hm} – ${formatTime(end)}` : `${formatTime(start)} – ${formatTime(end)}`
}

/** 60 → "1 hr", 90 → "1.5 hrs" */
export function formatDuration(minutes: number): string {
  const h = minutes / 60
  return `${h} ${h === 1 ? 'hr' : 'hrs'}`
}

// Dates are the club's calendar dates as "YYYY-MM-DD"; format them as UTC so the device timezone can't shift the day.
const utc = (date: string) => new Date(`${date}T00:00:00Z`)
const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...opts, timeZone: 'UTC' })
const shortDate = fmt({ month: 'short', day: 'numeric' })
const weekday = fmt({ weekday: 'short' })
const longDate = fmt({ weekday: 'long', month: 'short', day: 'numeric' })

/** Two-line label for the date strip: { day: "Today" | "Tomorrow" | "Fri", date: "Dec 11" } */
export function formatDateLabel(date: string, today: string): { day: string; date: string } {
  const d = utc(date)
  const days = Math.round((d.getTime() - utc(today).getTime()) / 86_400_000)
  return { day: days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : weekday.format(d), date: shortDate.format(d) }
}

/** "Friday, Dec 11" */
export const formatLongDate = (date: string): string => longDate.format(utc(date))

const shortDate2 = fmt({ weekday: 'short', month: 'short', day: 'numeric' })
/** "Fri, Dec 11" */
export const formatShortDate = (date: string): string => shortDate2.format(utc(date))
