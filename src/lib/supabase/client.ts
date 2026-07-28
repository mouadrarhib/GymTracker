import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY — copy .env.example to .env.local and fill in your Supabase project values."
  );
}

// Browser client — session stored in cookies (via @supabase/ssr) rather
// than localStorage, so a future server client can read the same session.
export function createClient() {
  return createBrowserClient<Database>(supabaseUrl!, supabasePublishableKey!);
}
