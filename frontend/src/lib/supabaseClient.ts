import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Centralized Finacate Supabase Browser Client (Vercel + Supabase-Only Architecture).
 *
 * Uses ONLY:
 *   - VITE_SUPABASE_URL
 *   - VITE_SUPABASE_PUBLISHABLE_KEY (with fallback to legacy VITE_SUPABASE_ANON_KEY)
 *
 * SECURITY GUARD:
 * Rejects any key starting with `sb_secret_` or carrying a `"role":"service_role"`
 * JWT claim so privileged backend credentials can never execute in browser code.
 */

const rawUrl = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
).trim();

const rawPublishableKey = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  ''
).trim();

export function detectPrivilegedKeyLeak(candidateKey: string): boolean {
  const trimmed = candidateKey.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('sb_secret_')) return true;

  // Check JWT payload if legacy 3-part token was provided
  const parts = trimmed.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = JSON.parse(atob(base64)) as { role?: string };
      if (json.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JSON middle segment; not a service_role JWT
    }
  }
  return false;
}

const hasPrivilegedKeyError = detectPrivilegedKeyLeak(rawPublishableKey);

const isValidSupabaseConfig =
  !hasPrivilegedKeyError &&
  rawUrl.startsWith('https://') &&
  rawPublishableKey.length > 15;

let singletonClient: SupabaseClient | null = isValidSupabaseConfig
  ? createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

let testOverrideClient: SupabaseClient | null | undefined = undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (testOverrideClient !== undefined) {
    return testOverrideClient;
  }
  return singletonClient;
}

export function isSupabaseConfigured(): boolean {
  if (testOverrideClient !== undefined) {
    return testOverrideClient !== null;
  }
  return singletonClient !== null;
}

export function hasFrontendKeySecurityViolation(): boolean {
  return hasPrivilegedKeyError;
}

/**
 * Used exclusively by Vitest unit/integration tests to inject an isolated
 * mock Supabase client without hitting live cloud data during test runs.
 */
export function setSupabaseClientForTesting(
  client: SupabaseClient | null | undefined
): void {
  testOverrideClient = client;
  if (client === undefined && isValidSupabaseConfig && !singletonClient) {
    singletonClient = createClient(rawUrl, rawPublishableKey);
  }
}
