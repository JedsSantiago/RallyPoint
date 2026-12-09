export type Guest = { name: string; mobile: string; email: string }

const PH_MOBILE = /^(?:\+?63|0)(9\d{9})$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Trim, validate and normalise guest details. Mobile numbers come back as +639XXXXXXXXX. */
export function validateGuest(input: Guest): { ok: true; guest: Guest } | { ok: false; errors: Partial<Record<keyof Guest, string>> } {
  const name = input.name.trim()
  const email = input.email.trim()
  const mobile = PH_MOBILE.exec(input.mobile.replace(/[\s-]/g, ''))

  const errors: Partial<Record<keyof Guest, string>> = {}
  if (name.length < 2) errors.name = 'Enter your name'
  if (!mobile) errors.mobile = 'Enter a PH mobile number, e.g. 0917 123 4567'
  if (!EMAIL.test(email)) errors.email = 'Enter a valid email'

  return mobile && Object.keys(errors).length === 0
    ? { ok: true, guest: { name, mobile: `+63${mobile[1]}`, email } }
    : { ok: false, errors }
}
