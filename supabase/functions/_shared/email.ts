export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null

  const email = value.normalize('NFKC').trim().toLowerCase()
  if (email.length === 0 || email.length > 254 || /[\u0000-\u001f\u007f\s]/.test(email)) return null
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) return null

  return email
}

export function isTokenHash(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}
