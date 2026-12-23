// Opt-in browser smoke test: runs the brief's demo script plus a few regressions in headless Chrome.
// Needs a running build and Chrome; no npm dependencies (Chrome DevTools Protocol over Node's built-in WebSocket).
//   npm run build && npm start        (in one terminal)
//   npm run smoke                     (in another)
// Env: SMOKE_URL (default http://localhost:3000), CHROME_PATH (default: standard Chrome install path).
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.env.SMOKE_URL ?? 'http://localhost:3000'
const CHROME = process.env.CHROME_PATH ?? {
  win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
}[process.platform] ?? 'google-chrome'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Injected into every page: a shiftable clock (to test "time passes") and DOM helpers.
const PAGE_SETUP = `(() => {
  const RealDate = Date; let offset = 0;
  window.__clock = { set: (ms) => { offset = ms - RealDate.now() }, add: (ms) => { offset += ms } };
  window.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(RealDate.now() + offset) } static now() { return RealDate.now() + offset } };
  window.T = {
    wait: (ms = 120) => new Promise((r) => setTimeout(r, ms)),
    rows: () => [...document.querySelectorAll('main:not([hidden]) ul button')].filter((b) => b.offsetParent),
    status: () => T.rows().map((b) => b.getAttribute('aria-label').split(', ')[1]),
    tap: async (i) => { T.rows()[i].click(); await T.wait() },
    pickDate: async (i) => { [...document.querySelectorAll('[aria-label=Date] button')].filter((b) => b.offsetParent)[i].click(); await T.wait() },
    court: async (n) => { [...document.querySelectorAll('[aria-label=Court] button')].find((b) => b.offsetParent && b.innerText.startsWith(n)).click(); await T.wait() },
    pressedCourt: () => [...document.querySelectorAll('[aria-label=Court] [aria-pressed=true]')].find((b) => b.offsetParent)?.innerText.split('\\n')[0],
    click: async (text) => { [...document.querySelectorAll('a, button')].find((e) => e.offsetParent && e.textContent.trim().startsWith(text)).click(); await T.wait(300) },
    home: async () => { [...document.querySelectorAll('a[href="/"]')].find((a) => a.offsetParent).click(); await T.wait(300) },
    bar: () => [...document.querySelectorAll('.fixed')].find((e) => e.getClientRects().length)?.innerText ?? '', // fixed elements have no offsetParent
    fill: (id, v) => { const el = document.getElementById(id); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) },
  };
})()`

const profile = mkdtempSync(join(tmpdir(), 'smoke-'))
const port = 9300 + Math.floor(Math.random() * 500)
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
let targets
for (let i = 0; i < 100 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json() } catch { await sleep(200) }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let id = 0
const pending = new Map()
ws.onmessage = (e) => { const m = JSON.parse(e.data); pending.get(m.id)?.(m); pending.delete(m.id) }
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })

/** Run async JS in the page; `return` its result. */
async function js(body) {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true })
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'page error')
  return r.result.result.value
}
async function waitFor(cond, ms = 10000) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
    if (await js(`return !!(${cond})`).catch(() => false)) return
  }
  throw new Error(`timed out waiting for: ${cond}`)
}
const pickerReady = `document.querySelector('main:not([hidden]) [aria-label=Date]')`
async function go(path, ready = 'document.body') {
  await send('Page.navigate', { url: BASE + path })
  await waitFor(`document.readyState === 'complete' && ${ready}`)
}

let failures = 0
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  →  ${JSON.stringify(detail)}`}`)
  if (!ok) failures++
}
async function scenario(name, fn) {
  try { await fn() } catch (e) { check(`${name}: ran without error`, false, String(e.message ?? e)) }
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true })
await send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_SETUP })

try {
  await scenario('demo script', async () => {
    await go('/')
    const facts = await js(`return ['Court 1', 'Court 4', '₱600 / court / hour', '8:00 AM – 12:00 AM'].every((t) => document.body.innerText.includes(t))`)
    check('1. landing shows courts, rate and hours', facts)
    check('   landing fits 375px', (await js('return document.documentElement.scrollWidth')) <= 375)

    await js(`[...document.querySelectorAll('section a')].find((a) => a.textContent.trim() === 'Book a court').click()`)
    await waitFor(pickerReady)
    const pick = await js(`await T.pickDate(1); await T.court('Court 1'); const s = T.status();
      const i = s.findIndex((x, k) => x === 'free' && s[k + 1] === 'free'); await T.tap(i); await T.tap(i + 1); return { i, bar: T.bar() }`)
    check('2. two neighbouring hours → 2 hrs · ₱1,200', /· 2 hrs/.test(pick.bar) && pick.bar.includes('₱1,200'), pick)
    check('   picker fits 375px', (await js('return document.documentElement.scrollWidth')) <= 375)

    const errors = await js(`await T.click('Continue'); await T.click('Confirm booking'); return [...document.querySelectorAll('[id$=-error]')].map((p) => p.textContent)`)
    check('3. empty form → three exact errors', JSON.stringify(errors) === JSON.stringify(['Enter your name', 'Enter a PH mobile number, e.g. 0917 123 4567', 'Enter a valid email']), errors)

    await js(`T.fill('name', 'Ana Cruz'); T.fill('mobile', '0917 123 4567'); T.fill('email', 'ana@example.com'); await T.wait(); await T.click('Confirm booking')`)
    await waitFor(`location.pathname === '/book/confirmed' && document.querySelector('h1')`)
    const done = await js(`return document.querySelector('main:not([hidden])').innerText`)
    check('4. confirmation shows a PB- reference and ₱1,200', /You[’']re booked!/.test(done) && /PB-[0-9A-F]{6}/.test(done) && done.includes('₱1,200'), done)

    await js(`await T.click('Book another court')`)
    await waitFor(pickerReady)
    const after = await js(`await T.pickDate(1); await T.court('Court 1'); return T.status()`)
    check('5. the booked hours now show as booked', after[pick.i] === 'booked' && after[pick.i + 1] === 'booked', after)

    const race = await js(`const k = T.status().indexOf('free'); await T.tap(k); await T.click('Continue');
      T.fill('name', 'Ben Reyes'); T.fill('mobile', '09181234567'); T.fill('email', 'ben@example.com'); await T.wait();
      const all = JSON.parse(localStorage.getItem('pb-poc-bookings')); const start = 480 + k * 60;
      all.push({ ...all[0], id: 'PB-TAB00A', start, end: start + 60 });  // another tab books the same hour first
      localStorage.setItem('pb-poc-bookings', JSON.stringify(all));
      await T.click('Confirm booking');
      return { notice: document.querySelector('main:not([hidden]) [role=status]')?.textContent, row: T.status()[k] }`)
    check('6. hour taken meanwhile → back to picker with notice', race.notice === 'Sorry, that time was just booked. Please choose another.' && race.row === 'booked', race)
  })

  await scenario('long booking, trimmed one hour at a time', async () => {
    await go('/')
    await js(`[...document.querySelectorAll('section a')].find((a) => a.textContent.trim() === 'Book a court').click()`)
    await waitFor(pickerReady)
    const r = await js(`let i = -1
      for (let d = 1; d < 8 && i < 0; d++) for (const c of ['Court 1', 'Court 2', 'Court 3', 'Court 4']) {
        await T.pickDate(d); await T.court(c)
        i = T.status().findIndex((_, k, s) => s.slice(k, k + 5).length === 5 && s.slice(k, k + 5).every((x) => x === 'free'))
        if (i >= 0) break
      }
      await T.tap(i); await T.tap(i + 4); const five = T.bar()
      await T.tap(i + 4); const four = T.bar()
      await T.tap(i); return { i, five, four, three: T.bar(), status: T.status().slice(i, i + 5) }`)
    check('5 hours in a row → 5 hrs · ₱3,000', /· 5 hrs/.test(r.five) && r.five.includes('₱3,000'), r)
    check('tapping the last, then the first selected hour removes one hour each', /· 4 hrs/.test(r.four) && /· 3 hrs/.test(r.three) && r.status.join() === 'free,selected,selected,selected,free', r)
  })

  await scenario('court link on a second visit', async () => {
    await go('/')
    await js(`document.querySelector('a[href="/book?court=c1"]').click()`)
    await waitFor(pickerReady)
    const first = await js('return T.pressedCourt()')
    await js(`await T.home()`)
    await waitFor(`location.pathname === '/'`)
    await js(`await T.wait(300); document.querySelector('a[href="/book?court=c3"]').click()`)
    await waitFor(`location.search === '?court=c3' && ${pickerReady}`)
    await js('await T.wait(300)')
    check('"Book this court" opens that court on a second visit', first === 'Court 1' && (await js('return T.pressedCourt()')) === 'Court 3', { first, second: await js('return T.pressedCourt()') })
  })

  await scenario('US version', async () => {
    await go('/us')
    const landing = await js('return document.body.innerText')
    check('/us landing shows dollars, no pesos', landing.includes('$35 / court / hour') && !landing.includes('₱'), landing)
    await js(`[...document.querySelectorAll('section a')].find((a) => a.textContent.trim() === 'Book a court').click()`)
    await waitFor(`location.pathname === '/us/book' && ${pickerReady}`)
    const us = await js(`await T.pickDate(2); await T.court('Court 2'); const i = T.status().indexOf('free'); await T.tap(i); const bar = T.bar();
      await T.click('Continue'); const placeholder = document.getElementById('mobile').placeholder;
      T.fill('name', 'Ann Lee'); T.fill('mobile', '(212) 555-0123'); T.fill('email', 'ann@example.com'); await T.wait(); await T.click('Confirm booking'); return { bar, placeholder }`)
    await waitFor(`location.pathname === '/us/book/confirmed' && document.querySelector('h1')`)
    const done = await js(`return document.querySelector('main:not([hidden])').innerText`)
    const links = await js(`return [...document.querySelectorAll('main:not([hidden]) a')].filter((a) => a.offsetParent).map((a) => a.getAttribute('href'))`)
    check('US booking stays in dollars through to the ticket', us.bar.includes('$35') && us.placeholder === '(212) 555-0123' && done.includes('$35') && !done.includes('₱'), { us, done })
    check('US pages link only to US pages', links.length > 0 && links.every((h) => h.startsWith('/us')), links)
  })

  await scenario('clock moves on', async () => {
    await go('/')
    // Page clock → 10:50 AM Manila today, before the booking page first mounts.
    await js(`const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date()); __clock.set(Date.parse(d + 'T02:50:00Z'))`)
    await js(`[...document.querySelectorAll('section a')].find((a) => a.textContent.trim() === 'Book a court').click()`)
    await waitFor(pickerReady)
    const before = await js(`await T.court('Court 1'); return T.status().slice(0, 6)`)
    await js(`await T.home()`)
    await waitFor(`location.pathname === '/'`)
    await js(`__clock.add(3 * 3600 * 1000); [...document.querySelectorAll('section a')].find((a) => a.textContent.trim() === 'Book a court').click()`) // now 1:50 PM
    await waitFor(`location.pathname === '/book' && ${pickerReady}`)
    await js('await T.wait(500)')
    const after = await js(`return T.status().slice(0, 6)`)
    check('hours that started while away show as past (11 AM–1 PM)', before[3] !== 'past' && after.slice(3, 6).every((s) => s === 'past'), { before, after })
  })
} finally {
  ws.close()
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/F', '/T', '/PID', String(chrome.pid)], { stdio: 'ignore' })
    else chrome.kill()
  } catch {}
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
