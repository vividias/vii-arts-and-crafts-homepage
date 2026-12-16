import { options, response } from '../_shared/cors.ts'
import { signedObjectUrl } from '../_shared/gcs.ts'
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const input = request.method === 'GET'
    ? Object.fromEntries(new URL(request.url).searchParams)
    : await request.json().catch(() => ({}))
  const { path, bucket = 'downloads' } = input
  if ((bucket !== 'images' && bucket !== 'downloads') || typeof path !== 'string' || !path || path.length > 512 || path.includes('..') || /[\u0000-\u001f\u007f]/.test(path)) {
    return response({ error: 'Invalid download.' }, 400, request)
  }
  const bucketName = bucket === 'images'
    ? Deno.env.get('GOOGLE_STORAGE_IMAGES_BUCKET')
    : Deno.env.get('GOOGLE_STORAGE_DOWNLOADS_BUCKET')
  if (!bucketName) return response({ error: 'Invalid storage bucket.' }, 400, request)
  try {
    const url = await signedObjectUrl(bucketName, String(path))
    if (new URL(request.url).searchParams.get('format') === 'json') {
      return response({ url }, 200, request)
    }
    return Response.redirect(url, 302)
  } catch (error) {
    console.error(error)
    return response({ error: 'Unable to create download link.' }, 500, request)
  }
})
