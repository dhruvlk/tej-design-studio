import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/env';

/** Used only for uploads from the admin panel. Storage policies check the signed-in user's role. */
export const browserDb = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
