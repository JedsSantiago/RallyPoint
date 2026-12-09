# Pickleball Court Booking — Interactive POC Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A clickable, mobile-first website with a landing page and a booking page. On the booking page a player picks a date and a court, then selects the hours they want directly on an hour-by-hour timetable (booked hours in clay red). They enter guest details and land on a confirmation page.

**Architecture:** This is a Next.js App Router app with no backend. Pure booking logic (time, slots, tap-to-select, pricing, validation) lives in `lib/` as plain TypeScript with Vitest tests. Availability comes from a deterministic mock seed plus bookings saved in `localStorage`. `lib/bookings.ts` mirrors the server rules in AGENTS.md (price computed on save, overlap rejected), so Supabase can replace it later behind the same functions. The UI components only render what `lib/` returns.

**Tech Stack:** Next.js (latest, TypeScript, App Router), Tailwind CSS v4, Vitest. No other dependencies.

**Spec:** `docs/PROJECT_BRIEF.md` and `docs/AGENTS.md`, plus the user's requests for this phase:
- "a website with a landing page and a booking page where I can select which court, and I can click how many hours I want to reserve. Operating hours are from 8am–12am. Make the UI/UX of choosing the time to reserve logical and intuitive."
- "a timetable setup where it shows the time like 8:00-9:00 … booked times are colored red."
- "remove the how long feature. Just let them choose directly on the time table how much time they want to reserve. Don't include text on the side of the timetable, only include the time. … not that many colors and use earth tone colors."

## Global Constraints

- **Operating hours: 8:00 AM–12:00 AM (midnight) every day.** This overrides the brief's 7:00 AM–10:00 PM. The timetable has 16 one-hour rows; the last is 11:00 PM – 12:00 AM.
- 4 courts, named "Court 1" to "Court 4". 1-hour slots. Slot length is configurable in `lib/config.ts` (`slotMinutes`).
- Booking length: 1 hour minimum, 3 hours maximum, contiguous whole slots.
- Rate: ₱600 per court per hour, flat. Bookable up to 30 days ahead: today plus the next 29 days, 30 dates in total.
- Money is stored as **integer centavos** and shown as ₱ with thousands separators and no decimals (₱1,200).
- Dates are `YYYY-MM-DD` strings in **Asia/Manila**. Times are minutes from Manila midnight (480 = 8:00 AM, 1440 = 12:00 AM). Never use the device timezone.
- Guest booking only: name, mobile number, email. No accounts.
- Placeholder branding. **Earth-tone palette of 7 tokens: 2 colours (olive, clay) and 5 neutrals**, all in the `@theme` block in `app/globals.css` (Task 1, Step 2). Nothing else may introduce a colour. All club facts live in `lib/config.ts`.
- **Timetable rows contain only the time text.** No status words beside the time. A row's state shows through colour, plus line-through for booked rows. Each row also has an `aria-label` that names its state, so screen readers still hear it, and one small legend sits above the timetable.
- Mobile-first. Everything must work at 375px width with no horizontal page scroll (the date strip scrolls on its own).
- **Out of scope for this plan:** Supabase, PayMongo, Resend, admin, real hold timers. The confirmation page must say "Demo — no payment taken". Because the mock store lives in each browser, "a second browser cannot book it" cannot be shown until there is a backend. In this POC, the same browser refuses an overlapping booking.
- Files in `lib/` import each other with **relative paths**, so Vitest runs with no config file.

## Booking page UX (the decision this plan locks in)

All steps are on one page, top to bottom: **When? → Which court? → Which hours?** A sticky summary bar at the bottom shows the selection and a Continue button.

```
┌──────────────────────────────────────┐
│ ← Rally Courts                       │
│ 1  Pick a date                       │
│ [Today ][Tmrw ][ Fri ][ Sat ]→           horizontal scroll, 30 dates
│ [Dec 9 ][Dec10][Dec11][Dec12]        │
│ 2  Pick a court                      │
│ ┌Court 1─────┐┌Court 2──────┐        │
│ │ 9 hrs free ││ Fully booked │        │  mini bar: one cell per hour,
│ │▮▮▯▯▯▮▯▯▯▯▯▯││ (disabled)   │        │  clay = booked
│ └────────────┘└──────────────┘        │
│ 3  Pick your time                    │
│ Tap a start time, then a later       │  one hint line
│ time to book up to 3 hours.          │
│ ■ Free  ■ Booked  ■ Selected         │  one legend line
│ ┌──────────────────────────────────┐ │
│ │ 8:00 – 9:00 AM                   │ │  past   (faded, today only)
│ │ 9:00 – 10:00 AM  (struck through)│ │  booked (clay tint)
│ │ 10:00 – 11:00 AM                 │ │  free   (paper)
│ │ 11:00 AM – 12:00 PM              │ │  selected (olive) ┐ 2 taps:
│ │ 12:00 – 1:00 PM                  │ │  selected (olive) ┘ 11 AM, then 12 PM
│ │ 1:00 – 2:00 PM   (struck through)│ │  booked
│ │ …                                │ │
│ │ 11:00 PM – 12:00 AM              │ │  free
│ └──────────────────────────────────┘ │
├──────────────────────────────────────┤
│ Court 1 · Fri, Dec 11                │  sticky summary bar
│ 11:00 AM – 1:00 PM · 2 hrs   ₱1,200  │
│                       [Continue →]   │
└──────────────────────────────────────┘
```

Rules (all in `tapHour`, Task 3):
- **First tap on a free hour** selects that one hour.
- **A later tap on another free hour** stretches the selection to cover both hours and everything between. Tapping an earlier hour stretches it backwards. This works only when the whole stretch is free and is 3 hours or less. Otherwise the tap starts a fresh 1-hour selection at the tapped hour.
- **Tapping any selected hour** clears the selection.
- Booked and past hours are disabled buttons, so tapping them does nothing.
- If the date or court changes and the selection is no longer free, it is cleared (`reconcileSelection`). Otherwise it is kept.
- The default date is today, or tomorrow if no 1-hour start is left today. The court comes from `?court=` or is left unpicked. Until a court is picked, step 3 shows "Pick a court to see its timetable."
- If no row is free, a line under the timetable reads "No free hours left on this court. Try another court or another day."
- With no selection, the summary bar reads "Tap a time to start" and Continue is disabled. Continue opens the details step on the same route: a summary card with a "Change" link back, the guest form, and a "Confirm booking" button.

## File Structure

```
app/globals.css                 Tailwind import + @theme colour tokens (only colour file)
app/layout.tsx                  html shell, font, metadata title = CLUB.name
app/page.tsx                    landing page (server component)
app/book/page.tsx               reads ?court=, renders <BookingFlow>
app/book/BookingFlow.tsx        'use client' — all booking state, summary bar, step switch
app/book/confirmed/page.tsx     'use client' — reads ?id=, shows the booking
components/booking/DateStrip.tsx
components/booking/CourtPicker.tsx
components/booking/Timetable.tsx
components/booking/GuestForm.tsx
lib/config.ts                   CLUB constants
lib/format.ts                   peso, time, slot, duration, date labels
lib/manila.ts                   Manila "today"/"now", date math, bookable dates, default date
lib/slots.ts                    timetable rows, tap-to-select, reconcile, price
lib/bookings.ts                 mock store: seed + localStorage, save/get
lib/guest.ts                    guest validation + mobile normalisation
tests/format.test.ts  tests/manila.test.ts  tests/slots.test.ts
tests/bookings.test.ts  tests/guest.test.ts
```

## Review Focus

1. **Late at night (Manila):** at 11:01 PM no starts remain today. The page must open on tomorrow, not show an empty today. At 10:30 PM, today still offers the 11:00 PM hour. *(Task 2: `defaultDate` tests)*
2. **Device not in Manila time / near midnight UTC:** "today" and past-hour fading must follow Manila. A laptop on UTC at 16:30Z is already the next day in Manila. *(Task 2: `manilaToday` tests)*
3. **Tapping across a booked hour or past the 3-hour cap:** the selection must never cover a booked hour or exceed 3 hours. The tap starts a fresh 1-hour selection instead. *(Task 3: `tapHour` tests)*
4. **Changing date or court after selecting:** a selection that is no longer free must be cleared, never submitted. *(Task 3: `reconcileSelection` tests)*
5. **Slot taken between picking and confirming** (two tabs, double tap): `saveBooking` must refuse the overlap. The UI then returns to the picker with "Sorry, that time was just booked. Please choose another." *(Task 4: overlap test. Task 7: UI step)*

---

### Task 1: Scaffold, theme, config and formatting

**Files:**
- Create (scaffold): `package.json`, `app/*`, `.gitignore` via create-next-app
- Modify: `app/globals.css`, `app/layout.tsx`, `package.json`
- Create: `lib/config.ts`, `lib/format.ts`, `tests/format.test.ts`

**Interfaces:**
- Produces:
  - `CLUB` from `lib/config.ts`: `{ name: string; openMinute: 480; closeMinute: 1440; slotMinutes: 60; minMinutes: 60; maxMinutes: 180; bookingWindowDays: 30; rateCentavosPerHour: 60000; courts: { id: string; name: string }[] }`. Courts are ids `c1`–`c4` with names `Court 1`–`Court 4`. Set `name: 'Rally Courts'` with the comment `// ponytail: placeholder until the client's business name is known`. Export it `as const`.
  - From `lib/format.ts`: `formatPeso(centavos: number): string`, `formatTime(minute: number): string`, `formatSlot(start: number, end: number): string`, `formatDuration(minutes: number): string`, `formatDateLabel(date: string, today: string): { day: string; date: string }`, `formatLongDate(date: string): string`.

- [ ] **Step 1: Scaffold.** In the project root (contains only `docs/`) run:
  `npx create-next-app@latest . --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes`
  then `npm i -D vitest`, and add `"test": "vitest run"` to `package.json` scripts and set `"name": "pickleball-poc"`.
  Copy `docs/AGENTS.md` to `./AGENTS.md` (create-next-app refuses a non-empty root, hence the copy now).
  Expected: `npm run dev` serves the Next starter page.

- [ ] **Step 2: Theme tokens.** Replace `app/globals.css` with `@import "tailwindcss";` plus one `@theme` block with exactly these 7 tokens:

  | Token | Hex | Used for |
  |---|---|---|
  | `--color-sand` | `#f3ece1` | page background |
  | `--color-paper` | `#fffbf4` | cards, free timetable rows, text on olive |
  | `--color-ink` | `#3b2f27` | main text (espresso) |
  | `--color-muted` | `#7a6b5d` | secondary text, past rows |
  | `--color-line` | `#e3d8c8` | borders, dividers, past row fill, free mini-bar cells |
  | `--color-olive` | `#5b6b3a` | primary: buttons, selected date / court / hours |
  | `--color-clay` | `#9c4128` | booked: row tint (`bg-clay/25`), booked time text, mini-bar cells, form errors |

  Set the body to `bg-sand text-ink`. In `layout.tsx` set `<html lang="en">` and metadata title to `CLUB.name`, and remove the starter content.

- [ ] **Step 3: Write the failing test** `tests/format.test.ts`:

```ts
import { expect, it } from 'vitest'
import { formatPeso, formatTime, formatSlot, formatDuration, formatDateLabel, formatLongDate } from '../lib/format'

it('formats pesos from integer centavos', () => {
  expect(formatPeso(60000)).toBe('₱600')
  expect(formatPeso(180000)).toBe('₱1,800')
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
```

- [ ] **Step 4: Run** `npm test`. Expected: FAIL, cannot find `../lib/format`.

- [ ] **Step 5: Implement `lib/config.ts` and `lib/format.ts`.** `formatPeso` uses `Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 })` on `centavos / 100`. `formatTime` is plain minute arithmetic (`minute % 1440`). The date functions parse `` `${date}T00:00:00Z` `` and format with `timeZone: 'UTC'`, so the device timezone can't shift the day. `formatSlot` joins with an en dash and spaces (` – `). It drops the first AM/PM when both ends share it.

- [ ] **Step 6: Run** `npm test`. Expected: PASS (4 tests).

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: scaffold Next.js app with earth-tone theme, club config and formatters"
```

---

### Task 2: Manila time helpers

**Files:**
- Create: `lib/manila.ts`, `tests/manila.test.ts`

**Interfaces:**
- Consumes: `CLUB` (Task 1).
- Produces: `manilaToday(now?: Date): string`, `manilaNowMinutes(now?: Date): number`, `addDays(date: string, n: number): string`, `bookableDates(now?: Date): string[]`, `defaultDate(now?: Date): string`. `now` defaults to `new Date()`.

- [ ] **Step 1: Write the failing test** `tests/manila.test.ts`:

```ts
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
```

- [ ] **Step 2: Run** `npm test -- manila`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/manila.ts`.** Use `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year:'numeric', month:'2-digit', day:'2-digit' })` for the date and `hourCycle: 'h23'` parts for the minutes. `addDays` uses UTC date arithmetic. A start is "left today" when `nowMinutes <= CLUB.closeMinute - CLUB.minMinutes`.

- [ ] **Step 4: Run** `npm test`. Expected: PASS.

- [ ] **Step 5: Commit** `git add lib/manila.ts tests/manila.test.ts && git commit -m "feat: Manila-time date helpers"`

---

### Task 3: Slot engine (timetable rows and tap-to-select)

**Files:**
- Create: `lib/slots.ts`, `tests/slots.test.ts`

**Interfaces:**
- Consumes: `CLUB` (Task 1).
- Produces:
  - `type Range = { start: number; end: number }`
  - `type Avail = { taken: Range[]; nowMinute: number | null }`. `nowMinute` is `null` when the date isn't today.
  - `type RowStatus = 'past' | 'booked' | 'selected' | 'free'`
  - `type Row = { start: number; end: number; status: RowStatus }`
  - `durationOptions(): number[]` returns the allowed lengths: multiples of `slotMinutes` from `minMinutes` to `maxMinutes`. Only `saveBooking` uses it, for validation.
  - `overlaps(a: Range, b: Range): boolean`, true when `a.start < b.end && b.start < a.end`.
  - `timetableRows(a: Avail & { selection: Range | null }): Row[]` gives one row per slot from open to close. Status priority: `past` (`start < nowMinute`), then `booked` (overlaps `taken`), then `selected` (inside `selection`), else `free`. The court card mini bar calls it with `selection: null`.
  - `tapHour(selection: Range | null, hourStart: number, a: Avail): Range | null` implements the tap rules in "Booking page UX". A range is "free" when it overlaps nothing in `taken` and `start >= nowMinute` (if set).
  - `reconcileSelection(selection: Range | null, a: Avail): Range | null` keeps the selection only if it is still free.
  - `priceCentavos(minutes: number): number` = `CLUB.rateCentavosPerHour * minutes / 60`.

- [ ] **Step 1: Write the failing test** `tests/slots.test.ts`:

```ts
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
```

- [ ] **Step 2: Run** `npm test -- slots`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/slots.ts`** to the interfaces above. The tap rule order is: tapped hour booked or past → return `selection` unchanged. Tapped hour inside `selection` → `null`. If `selection` exists, try `{ start: min, end: max }` of the selection and tapped hour: keep it if free and `≤ CLUB.maxMinutes`. Otherwise → the tapped hour alone.

- [ ] **Step 4: Run** `npm test`. Expected: PASS.

- [ ] **Step 5: Commit** `git add lib/slots.ts tests/slots.test.ts && git commit -m "feat: slot engine with timetable rows and tap-to-select"`

---

### Task 4: Mock booking store

**Files:**
- Create: `lib/bookings.ts`, `tests/bookings.test.ts`

**Interfaces:**
- Consumes: `CLUB`, `Range`, `overlaps`, `durationOptions`, `priceCentavos` (Tasks 1 and 3). `Guest` is a type-only import from `lib/guest.ts`. Define `Guest` in this task as `export type Guest = { name: string; mobile: string; email: string }` in `lib/guest.ts`. Task 7 adds the validator to that file.
- Produces:
  - `type Booking = Range & { id: string; courtId: string; date: string; guest: Guest; priceCentavos: number; createdAt: string }`
  - `type KV = Pick<Storage, 'getItem' | 'setItem'>`
  - `seedTaken(date: string, courtId: string): Range[]` (deterministic fake bookings)
  - `takenRanges(date: string, courtId: string, store?: KV): Range[]` (seed plus saved)
  - `saveBooking(input: Range & { courtId: string; date: string; guest: Guest }, store?: KV): { ok: true; booking: Booking } | { ok: false; error: 'taken' | 'invalid' }`
  - `getBooking(id: string, store?: KV): Booking | null`
  - The default `store` is `globalThis.localStorage`, with storage key `'pb-poc-bookings'`. Unreadable JSON counts as no saved bookings.
  - The id format is `'PB-' + crypto.randomUUID().slice(0, 6).toUpperCase()`. The price is computed inside `saveBooking`, never passed in.
  - `'invalid'` means: start not on a `slotMinutes` boundary, `start < openMinute`, `end > closeMinute`, length not in `durationOptions()`, or an unknown `courtId`.

- [ ] **Step 1: Write the failing test** `tests/bookings.test.ts`:

```ts
import { expect, it } from 'vitest'
import { seedTaken, takenRanges, saveBooking, getBooking } from '../lib/bookings'
import { bookableDates } from '../lib/manila'
import { CLUB } from '../lib/config'

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }
const guest = { name: 'Ana Cruz', mobile: '+639171234567', email: 'ana@example.com' }
const date = '2026-12-15'

it('seeds the same fake bookings every time, inside hours, one slot each', () => {
  expect(seedTaken(date, 'c1')).toEqual(seedTaken(date, 'c1'))
  for (const r of seedTaken(date, 'c1')) {
    expect(r.start).toBeGreaterThanOrEqual(480); expect(r.end).toBeLessThanOrEqual(1440); expect(r.end - r.start).toBe(60)
  }
})
it('seeds a believable 15–45% of hours as booked', () => {
  const dates = bookableDates(new Date('2026-12-09T02:00:00Z'))
  const booked = dates.flatMap(d => CLUB.courts.flatMap(c => seedTaken(d, c.id))).length
  const ratio = booked / (dates.length * CLUB.courts.length * 16)
  expect(ratio).toBeGreaterThan(0.15); expect(ratio).toBeLessThan(0.45)
})
it('saves a booking, prices it, and makes the range taken', () => {
  const s = mem()
  const free = Array.from({ length: 15 }, (_, i) => 480 + i * 60).find(t => !seedTaken(date, 'c2').some(r => r.start === t || r.start === t + 60))!
  const res = saveBooking({ courtId: 'c2', date, start: free, end: free + 120, guest }, s)
  if (!res.ok) throw new Error(res.error)
  expect(res.booking.id).toMatch(/^PB-[0-9A-F]{6}$/)
  expect(res.booking.priceCentavos).toBe(120000)
  expect(getBooking(res.booking.id, s)).toEqual(res.booking)
  expect(takenRanges(date, 'c2', s)).toContainEqual({ start: free, end: free + 120 })
  expect(saveBooking({ courtId: 'c2', date, start: free + 60, end: free + 120, guest }, s)).toEqual({ ok: false, error: 'taken' })
})
it('refuses ranges that clash with seeded bookings', () => {
  const d = bookableDates(new Date('2026-12-09T02:00:00Z')).find(x => seedTaken(x, 'c1').length > 0)!
  const r = seedTaken(d, 'c1')[0]
  expect(saveBooking({ courtId: 'c1', date: d, ...r, guest }, mem())).toEqual({ ok: false, error: 'taken' })
})
it('refuses invalid ranges and courts', () => {
  const s = mem()
  expect(saveBooking({ courtId: 'c1', date, start: 420, end: 480, guest }, s)).toEqual({ ok: false, error: 'invalid' })   // before open
  expect(saveBooking({ courtId: 'c1', date, start: 1380, end: 1500, guest }, s)).toEqual({ ok: false, error: 'invalid' }) // past midnight
  expect(saveBooking({ courtId: 'c1', date, start: 480, end: 720, guest }, s)).toEqual({ ok: false, error: 'invalid' })   // 4 hrs
  expect(saveBooking({ courtId: 'c9', date, start: 480, end: 540, guest }, s)).toEqual({ ok: false, error: 'invalid' })
})
it('survives corrupt storage', () => {
  const s = mem(); s.setItem('pb-poc-bookings', 'not json')
  expect(takenRanges(date, 'c1', s)).toEqual(seedTaken(date, 'c1'))
})
```

- [ ] **Step 2: Run** `npm test -- bookings`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/bookings.ts`** (and the `Guest` type in `lib/guest.ts`). Seed with FNV-1a, so the fake schedule is stable across reloads:

```ts
// ponytail: fake schedule for the demo; replace with a Supabase query behind takenRanges()
const hash = (s: string) => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) } return h >>> 0 }
// a slot is seeded as booked when hash(`${date}|${courtId}|${start}`) % 100 < 30
```

  Add a comment on `saveBooking`: `// ponytail: overlap check in the browser; the real build enforces it with a Postgres exclusion constraint`.

- [ ] **Step 4: Run** `npm test`. Expected: PASS. If the density test fails, adjust only the `< 30` threshold.

- [ ] **Step 5: Commit** `git add lib/bookings.ts lib/guest.ts tests/bookings.test.ts && git commit -m "feat: mock booking store with seeded availability"`

---

### Task 5: Landing page

**Files:**
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `CLUB`, `formatPeso`, `formatTime`, `priceCentavos`.
- Produces: links to `/book` and `/book?court=<id>`.

- [ ] **Step 1: Build `app/page.tsx`** as a server component with these sections, all facts read from `CLUB` and only theme tokens for colour:
  1. **Hero:** `CLUB.name`, the tagline "Book a pickleball court in under a minute.", and a primary button "Book a court" (`bg-olive text-paper`) linking to `/book`.
  2. **Quick facts row:** "Open daily 8:00 AM – 12:00 AM" (from `formatTime(openMinute)`/`formatTime(closeMinute)`), "₱600 / court / hour", "4 courts".
  3. **Courts:** one `bg-paper` card per court with its name, "₱600 / hour" and a "Book this court" link to `/book?court=c1` and so on.
  4. **Location:** a placeholder box reading "Map and address coming soon".
  5. **FAQ:** use native `<details>`/`<summary>`:
     - "How long can I book?" — "1 to 3 hours per booking."
     - "How far ahead can I book?" — "Up to 30 days."
     - "How do I pay?" — "GCash, Maya, QR Ph or card through PayMongo. (This demo does not take payment.)"
     - "Can I cancel?" — "Cancellation policy to be confirmed by the club."
  6. **Contact:** a placeholder mobile number and email, plus a footer.

- [ ] **Step 2: Verify.** Run `npm run build`. Expected: it compiles with no type or lint errors. Then `npm run dev`, open `http://localhost:3000` at 375px width, and check: no horizontal scroll, the hours read "8:00 AM – 12:00 AM", each court link opens `/book?court=cN`, the FAQ items expand, and no colour appears outside the 7 tokens.

- [ ] **Step 3: Commit** `git add app/page.tsx && git commit -m "feat: landing page"`

---

### Task 6: Booking picker (date → court → timetable)

**Files:**
- Create: `app/book/page.tsx`, `app/book/BookingFlow.tsx`, `components/booking/DateStrip.tsx`, `components/booking/CourtPicker.tsx`, `components/booking/Timetable.tsx`

**Interfaces:**
- Consumes: everything in Tasks 1–4.
- Produces:
  - `app/book/page.tsx`: `export default async function Page({ searchParams }: { searchParams: Promise<{ court?: string }> })` renders `<BookingFlow initialCourt={court ?? null} />`. Unknown ids are ignored by BookingFlow.
  - `BookingFlow({ initialCourt }: { initialCourt: string | null })` holds the state `{ now: Date | null; date: string; courtId: string | null; selection: Range | null; step: 'pick' | 'details'; notice: string | null }`. Task 7 adds the `details` step body.
  - `DateStrip({ dates, today, value, onChange }: { dates: string[]; today: string; value: string; onChange(d: string): void })`
  - `CourtPicker({ courts, rows, value, onChange }: { courts: { id: string; name: string }[]; rows: Record<string, Row[]>; value: string | null; onChange(id: string): void })`
  - `Timetable({ rows, onTap, emptyText }: { rows: Row[]; onTap(hourStart: number): void; emptyText: string | null })`

- [ ] **Step 1: Build the three components** following the wireframe and rules in "Booking page UX".
  - Every option is a `<button type="button">` with `aria-pressed`. Each group is wrapped in `role="group"` with an `aria-label`.
  - Tap targets are at least 44px tall. The selected style for date and court is `bg-olive text-paper`. Unselected options are `bg-paper border-line`.
  - `DateStrip` scrolls horizontally (`overflow-x-auto`, snap) and scrolls the selected date into view.
  - In `CourtPicker`, each card shows `formatDuration(freeRows * slotMinutes) + ' free'` and a 16-cell bar: booked cells `bg-clay`, past cells `bg-line opacity-50`, free cells `bg-line`. When no row is free, the card is disabled and reads "Fully booked".
  - `Timetable` renders the hint line "Tap a start time, then a later time to book up to 3 hours." and a legend of three swatches (Free = `bg-paper border-line`, Booked = `bg-clay/25`, Selected = `bg-olive`). Under them is a `<ul>` with one full-width `<button>` per `Row`.
    - **The button's only visible text is `formatSlot(start, end)`.** Nothing else goes inside the row.
    - Each button has `aria-label={formatSlot(...) + ', ' + statusWord}`, where statusWord is free, booked, past or selected.
    - Styles by status:
      - `free`: `bg-paper text-ink`. Tapping it calls `onTap(start)`.
      - `selected`: `bg-olive text-paper font-semibold`, `aria-pressed="true"`. Tapping it calls `onTap(start)`, which clears the selection.
      - `booked`: `bg-clay/25 text-clay line-through`, `disabled`.
      - `past`: `bg-line/60 text-muted`, `disabled`.
    - Rows are divided by `border-line`. `emptyText`, when set, shows under the list.

- [ ] **Step 2: Build `BookingFlow`.**
  - `now` is set in `useEffect` (client-only, so the server render can't mismatch on time or `localStorage`). Until it is set, render a simple loading skeleton.
  - Derived values: `today = manilaToday(now)`, `nowMinute = date === today ? manilaNowMinutes(now) : null`, `taken = takenRanges(date, courtId)`, `rows = timetableRows({ taken, nowMinute, selection })`. The court mini bars use `timetableRows({ taken: takenRanges(date, id), nowMinute, selection: null })` for each court.
  - `onTap = (h) => setSelection(tapHour(selection, h, { taken, nowMinute }))`. Use `selection = reconcileSelection(selection, …)` whenever date or court changes.
  - The initial date is `defaultDate(now)`. The initial court is `initialCourt` if it is in `CLUB.courts`, otherwise `null`.
  - The sticky summary bar (`fixed bottom-0 bg-paper border-t border-line`, with bottom padding on the page so content isn't hidden) shows court · `formatLongDate(date)` / `formatSlot(selection.start, selection.end)` · `formatDuration(len)` · `formatPeso(priceCentavos(len))`. With no selection it shows "Tap a time to start".
  - **Continue** (`bg-olive text-paper`) stays disabled until court and selection are set. It sets `step = 'details'`.
  - Show `notice` (if any) above step 1 in `text-clay`.

- [ ] **Step 3: Verify.** Run `npm run build` (expect a clean build), then `npm run dev` at 375px on `/book?court=c2` and check each item:
  - Court 2 is preselected.
  - The timetable shows 16 rows, from "8:00 – 9:00 AM" to "11:00 PM – 12:00 AM", each containing only its time.
  - Booked rows are clay-tinted and struck through.
  - On today, hours that have started are faded.
  - Tap one free row: it turns olive and the summary shows 1 hr · ₱600. Tap a free row two hours later: three rows turn olive and the summary shows 3 hrs · ₱1,800.
  - Tap a fourth hour beyond: the selection restarts at that hour.
  - Tap across a booked hour: the selection restarts.
  - Tap a selected row: it clears.
  - Booked and past rows can't be tapped.
  - Changing the date clears a selection that isn't free there.
  - A fully booked or past-only day shows the empty-state text.

- [ ] **Step 4: Commit** `git add app/book components/booking && git commit -m "feat: booking page with tap-to-select timetable"`

---

### Task 7: Guest details, save and confirmation

**Files:**
- Modify: `lib/guest.ts`, `app/book/BookingFlow.tsx`
- Create: `components/booking/GuestForm.tsx`, `app/book/confirmed/page.tsx`, `tests/guest.test.ts`

**Interfaces:**
- Consumes: `Guest`, `saveBooking`, `getBooking` (Task 4), and the formatters.
- Produces:
  - `validateGuest(input: Guest): { ok: true; guest: Guest } | { ok: false; errors: Partial<Record<keyof Guest, string>> }`. It trims every field and normalises the mobile number to `+639XXXXXXXXX`.
  - `GuestForm({ onSubmit, submitting }: { onSubmit(g: Guest): void; submitting: boolean })`

- [ ] **Step 1: Write the failing test** `tests/guest.test.ts`:

```ts
import { expect, it } from 'vitest'
import { validateGuest } from '../lib/guest'

it('accepts and normalises PH mobile formats', () => {
  const r = validateGuest({ name: ' Ana Cruz ', mobile: '0917 123 4567', email: 'ana@example.com' })
  expect(r).toEqual({ ok: true, guest: { name: 'Ana Cruz', mobile: '+639171234567', email: 'ana@example.com' } })
  const r2 = validateGuest({ name: 'Ana', mobile: '+63 917-123-4567', email: 'ana@example.com' })
  expect(r2.ok && r2.guest.mobile).toBe('+639171234567')
})
it('returns field errors with exact copy', () => {
  expect(validateGuest({ name: '', mobile: '12345', email: 'ana@' })).toEqual({ ok: false, errors: {
    name: 'Enter your name',
    mobile: 'Enter a PH mobile number, e.g. 0917 123 4567',
    email: 'Enter a valid email',
  } })
})
```

- [ ] **Step 2: Run** `npm test -- guest`. Expected: FAIL, `validateGuest` is not exported.

- [ ] **Step 3: Implement `validateGuest`.** Name must be at least 2 characters after trimming. For the mobile number, strip spaces and dashes, then match `^(?:\+?63|0)9\d{9}$`. Email uses `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.

- [ ] **Step 4: Run** `npm test`. Expected: all suites PASS.

- [ ] **Step 5: Build `GuestForm` and the details step.**
  - `GuestForm` labels: "Full name", "Mobile number" (`inputMode="tel"`, `autoComplete="tel"`), "Email" (`type="email"`). Inputs are `bg-paper border-line`. Field errors show under each input in `text-clay` and are linked with `aria-describedby`.
  - The details step shows a summary card (court, long date, slot, duration, total) with a "Change" button that sets `step = 'pick'`, then the form, then the button "Confirm booking · ₱X,XXX" (`bg-olive text-paper`).
  - On submit, call `validateGuest` and then `saveBooking` with `selection`.
    - On `taken`: set `step = 'pick'`, set `selection = null`, set notice "Sorry, that time was just booked. Please choose another.", and re-read `takenRanges`.
    - On `invalid`: set notice "Something went wrong — please pick your time again."
    - On `ok`: `router.push('/book/confirmed?id=' + booking.id)`.

- [ ] **Step 6: Build `app/book/confirmed/page.tsx`.** It is a client component that reads `id` with `useSearchParams`, wrapped in `<Suspense>`, and loads the booking with `getBooking` in `useEffect`.
  - It shows a "You're booked!" heading, the reference id, court, long date, slot, duration, total, and "Confirmation sent to {email}".
  - It shows a muted note: "Demo — no payment taken."
  - It has links "Book another court" → `/book` and "Back to home" → `/`.
  - If no booking is found it shows "We couldn't find that booking." with a link to `/book`.

- [ ] **Step 7: Run the demo script at 375px** (`npm run dev`) and check every line:
  1. The landing page shows courts, the rate and the hours.
  2. "Book a court" → pick tomorrow → Court 1 → tap two free neighbouring rows (for example 6:00 – 7:00 PM, then 7:00 – 8:00 PM) → both turn olive and the summary reads "6:00 – 8:00 PM · 2 hrs · ₱1,200".
  3. Continue → submit an empty form → the three exact error messages show.
  4. Fill in valid details → Confirm → the confirmation page shows a `PB-XXXXXX` reference and ₱1,200.
  5. Book another → same date and court → the two rows you booked are now clay-tinted and struck through, and the court card bar shows those hours in clay.
  6. Open the details step for a slot in two tabs, confirm in tab A, then confirm in tab B → tab B returns to the picker with the "just booked" notice.
  7. `npm test` and `npm run build` both pass.

- [ ] **Step 8: Commit** `git add -A && git commit -m "feat: guest details, mock confirmation and booking save"`
