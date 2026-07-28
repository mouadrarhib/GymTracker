"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/data/auth";
import { getProfile } from "@/lib/data/profiles";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    getCurrentUser().then(async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }
      const profile = await getProfile(user.id);
      router.replace(profile ? "/dashboard" : "/onboarding");
    });
  }, [router]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg">
      <p className="font-display text-3xl font-bold uppercase tracking-widest text-accent">
        Plate Log
      </p>
      <div className="h-1 w-16 animate-pulse rounded-full bg-bg-raised" />
    </div>
  );
}
