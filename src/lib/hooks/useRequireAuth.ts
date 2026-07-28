"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/data/auth";
import { getProfile } from "@/lib/data/profiles";
import type { Profile, User } from "@/lib/types";
import { useLocalData } from "./useLocalData";

export function useRequireAuth(): {
  loading: boolean;
  user: User | null;
  profile: Profile | null;
} {
  const router = useRouter();

  const user = useLocalData<User | null>(() => getCurrentUser(), null);
  const profile = useLocalData<Profile | null>(() => (user ? getProfile(user.id) : null), null);

  // Runs client-only (after mount), so it can read localStorage directly
  // without the SSR-hydration gating `useLocalData` applies to rendered
  // output — a redirect decision isn't rendered, so there's no mismatch risk.
  useEffect(() => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    if (!getProfile(currentUser.id)) {
      router.replace("/onboarding");
    }
  }, [user, profile, router]);

  return { loading: !user || !profile, user, profile };
}
