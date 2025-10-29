import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Handle missing environment variables gracefully during build
const isValidUrl = (url: string | undefined): boolean => {
  if (!url) return false
  try {
    new URL(url)
    return !url.includes('your-production-supabase-url')
  } catch {
    return false
  }
}

// Use fallback values during build if environment variables are not properly set
const fallbackUrl = 'https://placeholder.supabase.co'
const fallbackKey = 'placeholder-anon-key'

const finalUrl = isValidUrl(supabaseUrl) ? supabaseUrl! : fallbackUrl
const finalKey = supabaseAnonKey && !supabaseAnonKey.includes('your-production') ? supabaseAnonKey : fallbackKey

// Only log warning in runtime, not during build
if (process.env.NODE_ENV !== 'production' && (!isValidUrl(supabaseUrl) || !supabaseAnonKey || supabaseAnonKey.includes('your-production'))) {
  console.warn('Using fallback Supabase configuration. Please set proper NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for production.')
}

export const supabaseServer = createClient(finalUrl, finalKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})