import { options, response } from '../_shared/cors.ts'
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const { path } = await request.json().catch(() => ({}))
  if (!path || String(path).includes('..')) return response({ error: 'Invalid download.' }, 400)
  const base = `https://storage.googleapis.com/${Deno.env.get('GOOGLE_STORAGE_BUCKET')}`
  return Response.redirect(`${base}/${encodeURIComponent(String(path))}`, 302)
})
