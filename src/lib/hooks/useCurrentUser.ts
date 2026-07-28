"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

// Like useRequireAuth but doesn't redirect based on onboarding status —
// used by the onboarding page itself, which only needs "is someone signed in".
export function useCurrentUser(): { loading: boolean; user: User | null } {
  const router = useRouter();
  const [state, setState] = useState<{ loading: boolean; user: User | null }>({ loading: true, user: null });

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    function resolve(user: User | null) {
      if (!active) return;
      if (!user) {
        setState({ loading: false, user: null });
        router.replace("/login");
        return;
      }
      setState({ loading: false, user });
    }

    supabase.auth.getUser().then(({ data }) => resolve(data.user));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => resolve(session?.user ?? null));

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  return state;
}
