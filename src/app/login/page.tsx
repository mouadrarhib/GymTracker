"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { logIn, signUp } from "@/lib/data/auth";
import { getProfile } from "@/lib/data/profiles";
import { Button } from "@/components/ui/Button";
import { Input, Label, FieldGroup, ErrorText } from "@/components/ui/Field";
import { cn } from "@/lib/cn";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmEmailSent, setConfirmEmailSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = mode === "signup" ? await signUp(name, email, password) : await logIn(email, password);

    if (!result.ok || !result.user) {
      setError(result.error ?? "Something went wrong.");
      setSubmitting(false);
      return;
    }

    if (result.needsEmailConfirmation) {
      setConfirmEmailSent(true);
      setSubmitting(false);
      return;
    }

    const profile = await getProfile(result.user.id);
    router.replace(profile ? "/dashboard" : "/onboarding");
  }

  if (confirmEmailSent) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
        <p className="font-display text-2xl font-bold uppercase tracking-wide text-accent">Check your email</p>
        <p className="max-w-xs text-sm text-text-secondary">
          We sent a confirmation link to <span className="text-text-primary">{email}</span>. Follow it, then come
          back and sign in.
        </p>
        <Button
          className="mt-2"
          onClick={() => {
            setConfirmEmailSent(false);
            setMode("signin");
          }}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col justify-center overflow-hidden bg-bg px-6 py-12">
      {/* Signature element — a faint stacked-plate ring behind the wordmark */}
      <div className="pointer-events-none absolute left-1/2 top-[-4rem] -translate-x-1/2">
        <div className="h-[26rem] w-[26rem] rounded-full border-[24px] border-bg-elevated" />
        <div className="absolute inset-8 rounded-full border-[16px] border-bg-raised" />
      </div>

      <div className="relative mx-auto w-full max-w-sm">
        <div className="mb-10 text-center">
          <p className="font-display text-4xl font-bold uppercase tracking-widest text-text-primary">
            Plate <span className="text-accent">Log</span>
          </p>
          <p className="mt-2 text-sm text-text-secondary">Track your training. Own your numbers.</p>
        </div>

        <div className="mb-6 flex rounded-lg border border-border-strong bg-bg-raised p-1">
          {(["signin", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={cn(
                "flex-1 rounded-md py-2 text-xs font-semibold uppercase tracking-wide transition-colors",
                mode === m ? "bg-accent text-accent-ink" : "text-text-secondary"
              )}
            >
              {m === "signin" ? "Sign in" : "Create account"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "signup" && (
            <FieldGroup>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Alex Rivera"
              />
            </FieldGroup>
          )}
          <FieldGroup>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
            />
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
            />
          </FieldGroup>

          {error && <ErrorText>{error}</ErrorText>}

          <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting}>
            {mode === "signin" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-text-muted">Synced securely to your account via Supabase.</p>
      </div>
    </div>
  );
}
