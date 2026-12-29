export function monthKey(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export function isSameMonth(a: string | Date, b: string | Date): boolean {
  const ka = monthKey(a)
  const kb = monthKey(b)
  return ka !== '' && ka === kb
}
