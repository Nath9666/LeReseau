import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "@/lib/env";

/** Client Supabase côté navigateur. */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabaseKey);
}
