import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Handle missing environment variables gracefully during build
const isValidUrl = (url: string | undefined): boolean => {
  if (!url) return false;
  try {
    new URL(url);
    return !url.includes('your-production-supabase-url');
  } catch {
    return false;
  }
};

// Use fallback values during build if environment variables are not properly set
const fallbackUrl = 'https://placeholder.supabase.co';
const fallbackKey = 'placeholder-anon-key';

const finalUrl = isValidUrl(supabaseUrl) ? supabaseUrl! : fallbackUrl;
const finalKey = supabaseAnonKey && !supabaseAnonKey.includes('your-production') ? supabaseAnonKey : fallbackKey;

// Only throw error in runtime, not during build
if (typeof window !== 'undefined' && (!isValidUrl(supabaseUrl) || !supabaseAnonKey || supabaseAnonKey.includes('your-production'))) {
  console.error('Missing or invalid Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
}

// Supabase for auth only - optimized for Vercel
export const supabase = createClient(finalUrl, finalKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
  global: {
    fetch: typeof window !== 'undefined' ? window.fetch.bind(window) : undefined,
    headers: {
      'X-Client-Info': 'supabase-js-web',
    },
  },
  db: {
    schema: 'public',
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});