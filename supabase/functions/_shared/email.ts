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

export function sanitizeEmailHtml(html: string) {
  return html
    .replace(/<(script|iframe|object|embed|form|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?(?:base|meta)[^>]*>/gi, '')
    .replace(/\s(?:on[a-z]+|srcdoc)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data):[^"']*\1/gi, '')
    .replace(/\s(?:href|src)\s*=\s*(?:javascript|vbscript|data):[^\s>]+/gi, '')
}

export function downloadUrl(path: string, bucket: 'images' | 'downloads' = 'downloads') {
  const baseUrl = Deno.env.get('SUPABASE_URL')
  if (!baseUrl) throw new Error('Supabase URL is not configured')
  const query = new URLSearchParams({ bucket, path })
  return `${baseUrl.replace(/\/$/, '')}/functions/v1/download?${query}`
}
