import { expect, it } from 'vitest'
import { validateGuest } from '../lib/guest'

it('accepts and normalises PH mobile formats', () => {
  const r = validateGuest({ name: ' Ana Cruz ', mobile: '0917 123 4567', email: 'ana@example.com' })
  expect(r).toEqual({ ok: true, guest: { name: 'Ana Cruz', mobile: '+639171234567', email: 'ana@example.com' } })
  const r2 = validateGuest({ name: 'Ana', mobile: '+63 917-123-4567', email: 'ana@example.com' })
  expect(r2.ok && r2.guest.mobile).toBe('+639171234567')
})
it('accepts US phone formats for the US demo only', () => {
  for (const mobile of ['(212) 555-0123', '212.555.0123', '+1 212 555 0123']) {
    const r = validateGuest({ name: 'Ann Lee', mobile, email: 'ann@example.com' }, 'US')
    expect(r.ok && r.guest.mobile).toBe('+12125550123')
    expect(validateGuest({ name: 'Ann Lee', mobile, email: 'ann@example.com' }).ok).toBe(false)
  }
  expect(validateGuest({ name: 'Ann Lee', mobile: '0917 123 4567', email: 'ann@example.com' }, 'US').ok).toBe(false)
})
it('returns field errors with exact copy', () => {
  expect(validateGuest({ name: '', mobile: '12345', email: 'ana@' })).toEqual({ ok: false, errors: {
    name: 'Enter your name',
    mobile: 'Enter a PH mobile number, e.g. 0917 123 4567',
    email: 'Enter a valid email',
  } })
})
