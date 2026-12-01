'use client';
// Browser Supabase client (project "ollo"). The publishable key is public by design: every table
// has row-level security, and clients may only touch their own rows (supabase/migrations).
// Never put a secret / service-role key in the site.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Next inlines these at build time; other bundles (preview page, Figma plugin) have no `process`.
// Each read is written out literally so Next can still replace it.
function envUrl(): string | undefined {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
  } catch {
    return undefined;
  }
}
function envKey(): string | undefined {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || undefined;
  } catch {
    return undefined;
  }
}
export const SUPABASE_URL = envUrl() ?? 'https://sqesyzytkmouwfjemppn.supabase.co';
export const SUPABASE_KEY = envKey() ?? 'sb_publishable_Zf9DfVfeHr3Z9-Jl7I9iOw_V1I3cY5p';

let client: SupabaseClient | null = null;

/** The one browser client (session in localStorage, refreshed automatically). */
export function supabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    });
  }
  return client;
}
