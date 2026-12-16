import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

export const supabase = url && publishableKey ? createClient(url, publishableKey) : null

export function functionsUrl(name: string) {
  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured')
  return `${url}/functions/v1/${name}`
}

export function supabasePublishableKey() {
  if (!publishableKey) throw new Error('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not configured')
  return publishableKey
}
