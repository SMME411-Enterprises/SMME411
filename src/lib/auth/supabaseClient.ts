import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getSafeEnv } from '../env/safeEnv';

const supabaseUrl = getSafeEnv('SUPABASE_URL');
const supabaseAnonKey = getSafeEnv('SUPABASE_ANON_KEY');

export const isSupabaseAuthConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// A real Supabase client used only for authentication (sign in/up/out, session
// restore). The rest of the app's data layer (src/lib/db/supabase.ts) is a
// separate local-storage mock and is not affected by this client.
export const supabaseAuth: SupabaseClient | null = isSupabaseAuthConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface Profile {
  id: string;
  role: 'trader' | 'investor' | 'municipal' | 'admin';
  full_name: string | null;
  business_name: string | null;
  phone: string | null;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabaseAuth) return null;
  const { data, error } = await supabaseAuth
    .from('profiles')
    .select('id, role, full_name, business_name, phone')
    .eq('id', userId)
    .single();
  if (error) {
    console.warn('[supabaseClient] Failed to fetch profile:', error.message);
    return null;
  }
  return data as Profile;
}
