import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://jgyuejhukyxxgbrnrqvn.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eJ89MSNN9z6nxWyUWuKXkg_BUQZfYBl';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});
