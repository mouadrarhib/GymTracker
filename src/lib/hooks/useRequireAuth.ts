"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getProfile } from "@/lib/data/profiles";
import type { Profile } from "@/lib/types";

interface AuthState {
  loading: boolean;
  user: User | null;
  profile: Profile | null;
}

export function useRequireAuth(): AuthState {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ loading: true, user: null, profile: null });

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function resolve(user: User | null) {
      if (!user) {
        if (active) setState({ loading: false, user: null, profile: null });
        router.replace("/login");
        return;
      }
      const profile = await getProfile(user.id);
      if (!active) return;
      if (!profile) {
        setState({ loading: false, user, profile: null });
        router.replace("/onboarding");
        return;
      }
      setState({ loading: false, user, profile });
    }

    supabase.auth.getUser().then(({ data }) => resolve(data.user));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      resolve(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  return state;
}
