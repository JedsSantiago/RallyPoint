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
