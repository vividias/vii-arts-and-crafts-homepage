import { options, response } from '../_shared/cors.ts'
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const { path, bucket = 'downloads' } = await request.json().catch(() => ({}))
  if (!path || String(path).includes('..')) return response({ error: 'Invalid download.' }, 400, request)
  const bucketName = bucket === 'images'
    ? Deno.env.get('GOOGLE_STORAGE_IMAGES_BUCKET')
    : bucket === 'downloads'
      ? Deno.env.get('GOOGLE_STORAGE_DOWNLOADS_BUCKET')
      : null
  if (!bucketName) return response({ error: 'Invalid storage bucket.' }, 400, request)
  const encodedPath = String(path).split('/').map((part) => encodeURIComponent(part)).join('/')
  return Response.redirect(`https://storage.googleapis.com/${bucketName}/${encodedPath}`, 302)
})
