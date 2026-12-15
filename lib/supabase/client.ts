import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export const supabase = url && anonKey ? createClient(url, anonKey) : null

export function functionsUrl(name: string) {
  if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured')
  return `${url}/functions/v1/${name}`
}

export function publicSupabaseKey() {
  if (!anonKey) throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured')
  return anonKey
}
