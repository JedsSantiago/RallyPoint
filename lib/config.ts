// All club facts in one place. Replace with the client's answers when they arrive.
export const CLUB = {
  name: 'Rally Courts', // ponytail: placeholder until the client's business name is known
  openMinute: 8 * 60, // 8:00 AM
  closeMinute: 24 * 60, // 12:00 AM (midnight)
  slotMinutes: 60,
  minMinutes: 60, // no maximum: players can book as many free hours in a row as they like
  bookingWindowDays: 30,
  rateCentavosPerHour: 60_000, // ₱600
  courts: [
    { id: 'c1', name: 'Court 1' },
    { id: 'c2', name: 'Court 2' },
    { id: 'c3', name: 'Court 3' },
    { id: 'c4', name: 'Court 4' },
  ],
} as const
