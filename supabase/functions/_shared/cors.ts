const configuredOrigins = [
  Deno.env.get('SITE_URL'),
  ...(Deno.env.get('ALLOWED_ORIGINS') ?? '').split(','),
  'http://localhost:3000',
  'http://127.0.0.1:3000',
].filter((origin): origin is string => Boolean(origin)).map((origin) => origin.trim())

function corsHeaders(request: Request) {
  const origin = request.headers.get('Origin')
  const allowedOrigin = origin && configuredOrigins.includes(origin) ? origin : configuredOrigins[0] ?? 'null'
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  }
}

export function response(body: unknown, status = 200, request: Request = new Request('http://localhost')) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
  })
}

export function options(request: Request) {
  return request.method === 'OPTIONS' ? new Response('ok', { headers: corsHeaders(request) }) : null
}

export async function hash(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes)).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function token() {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '')
}
