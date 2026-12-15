import { options, response } from '../_shared/cors.ts'
import { signedObjectUrl } from '../_shared/gcs.ts'
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const input = request.method === 'GET'
    ? Object.fromEntries(new URL(request.url).searchParams)
    : await request.json().catch(() => ({}))
  const { path, bucket = 'downloads' } = input
  if (!path || String(path).includes('..')) return response({ error: 'Invalid download.' }, 400, request)
  const bucketName = bucket === 'images'
    ? Deno.env.get('GOOGLE_STORAGE_IMAGES_BUCKET')
    : bucket === 'downloads'
      ? Deno.env.get('GOOGLE_STORAGE_DOWNLOADS_BUCKET')
      : null
  if (!bucketName) return response({ error: 'Invalid storage bucket.' }, 400, request)
  try {
    const url = await signedObjectUrl(bucketName, String(path))
    return Response.redirect(url, 302)
  } catch (error) {
    console.error(error)
    return response({ error: 'Unable to create download link.' }, 500, request)
  }
})
