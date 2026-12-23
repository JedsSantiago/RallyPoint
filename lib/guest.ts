import type { Market } from './market'

export type Guest = { name: string; mobile: string; email: string }

const PHONES = {
  PH: { re: /^(?:\+?63|0)(9\d{9})$/, prefix: '+63', error: 'Enter a PH mobile number, e.g. 0917 123 4567' },
  US: { re: /^(?:\+?1)?([2-9]\d{2}[2-9]\d{6})$/, prefix: '+1', error: 'Enter a US phone number, e.g. (212) 555-0123' },
}
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Trim, validate and normalise guest details. Mobile numbers come back as +639XXXXXXXXX, or +1XXXXXXXXXX for the US. */
export function validateGuest(input: Guest, country: Market['phone'] = 'PH'): { ok: true; guest: Guest } | { ok: false; errors: Partial<Record<keyof Guest, string>> } {
  const name = input.name.trim()
  const email = input.email.trim()
  const phone = PHONES[country]
  const mobile = phone.re.exec(input.mobile.replace(/[\s().-]/g, ''))

  const errors: Partial<Record<keyof Guest, string>> = {}
  if (name.length < 2) errors.name = 'Enter your name'
  if (!mobile) errors.mobile = phone.error
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email'

  return mobile && Object.keys(errors).length === 0
    ? { ok: true, guest: { name, mobile: `${phone.prefix}${mobile[1]}`, email } }
    : { ok: false, errors }
}
