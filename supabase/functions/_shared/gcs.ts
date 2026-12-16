type ServiceAccount = { client_email: string; private_key: string }

function encode(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
}

function hex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function pemToDer(pem: string) {
  const base64 = pem.replace(/-----BEGIN PRIVATE KEY-----/, '').replace(/-----END PRIVATE KEY-----/, '').replace(/\s/g, '')
  const binary = atob(base64)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

function account() {
  const value = Deno.env.get('GOOGLE_STORAGE_SERVICE_ACCOUNT_JSON')
  if (!value) throw new Error('Google service account is not configured')
  return JSON.parse(value) as ServiceAccount
}

async function sign(value: string, privateKey: string) {
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(privateKey.replace(/\\n/g, '\n')), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  return crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(value))
}

export async function signedObjectUrl(bucket: string, objectName: string, lifetime = 900) {
  const serviceAccount = account()
  const now = new Date()
  const timestamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
  const date = timestamp.slice(0, 8)
  const scope = `${date}/auto/storage/goog4_request`
  const credential = `${serviceAccount.client_email}/${scope}`
  const canonicalUri = `/${bucket}/${objectName.split('/').map(encode).join('/')}`
  const query = [
    ['X-Goog-Algorithm', 'GOOG4-RSA-SHA256'],
    ['X-Goog-Credential', credential],
    ['X-Goog-Date', timestamp],
    ['X-Goog-Expires', String(lifetime)],
    ['X-Goog-SignedHeaders', 'host'],
  ].sort(([left], [right]) => left.localeCompare(right))
  const canonicalQuery = query.map(([key, value]) => `${encode(key)}=${encode(value)}`).join('&')
  const canonicalRequest = ['GET', canonicalUri, canonicalQuery, 'host:storage.googleapis.com\n', 'host', 'UNSIGNED-PAYLOAD'].join('\n')
  const requestHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalRequest))
  const stringToSign = ['GOOG4-RSA-SHA256', timestamp, scope, hex(new Uint8Array(requestHash))].join('\n')
  const signature = await sign(stringToSign, serviceAccount.private_key)
  return `https://storage.googleapis.com${canonicalUri}?${canonicalQuery}&X-Goog-Signature=${hex(new Uint8Array(signature))}`
}
