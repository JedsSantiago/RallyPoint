/** What differs between the Philippine demo (/) and the US demo (/us). Plain data, so it can be passed to client components. */
export type Market = {
  base: '' | '/us' // prefix for links inside this version
  locale: string
  currency: 'PHP' | 'USD'
  rateCentsPerHour: number // integer centavos or cents
  timeZone?: string // undefined = the visitor's own time zone
  phone: 'PH' | 'US'
}

export const PH: Market = {
  base: '',
  locale: 'en-PH',
  currency: 'PHP',
  rateCentsPerHour: 60_000, // ₱600
  timeZone: 'Asia/Manila',
  phone: 'PH',
}

export const US: Market = {
  base: '/us',
  locale: 'en-US',
  currency: 'USD',
  rateCentsPerHour: 3_500, // $35
  phone: 'US',
}
