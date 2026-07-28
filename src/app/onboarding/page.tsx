"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser } from "@/lib/data/auth";
import { saveProfile } from "@/lib/data/profiles";
import type { ActivityLevel, Goal, Profile, Sex, User } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { StatCard } from "@/components/ui/StatCard";
import { OptionTile } from "@/components/ui/OptionTile";
import { useLocalData } from "@/lib/hooks/useLocalData";

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string; hint: string }[] = [
  { value: "sedentary", label: "Sedentary", hint: "Little to no exercise" },
  { value: "light", label: "Light", hint: "1-3 workouts / week" },
  { value: "moderate", label: "Moderate", hint: "3-5 workouts / week" },
  { value: "very_active", label: "Very active", hint: "6-7 workouts / week" },
];

const GOAL_OPTIONS: { value: Goal; label: string; hint: string }[] = [
  { value: "muscle_gain", label: "Muscle gain", hint: "Hypertrophy-focused, calorie surplus" },
  { value: "fat_loss", label: "Fat loss", hint: "Higher reps, calorie deficit" },
  { value: "recomposition", label: "Recomposition", hint: "Strength-focused, slight deficit" },
  { value: "maintenance", label: "Maintenance", hint: "General fitness upkeep" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const user = useLocalData<User | null>(() => getCurrentUser(), null);
  const [step, setStep] = useState<1 | 2>(1);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [age, setAge] = useState("30");
  const [sex, setSex] = useState<Sex>("male");
  const [heightCm, setHeightCm] = useState("175");
  const [weightKg, setWeightKg] = useState("80");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>("moderate");
  const [goal, setGoal] = useState<Goal>("muscle_gain");
  const [injuryNotes, setInjuryNotes] = useState("");
  const [backInjuryFlag, setBackInjuryFlag] = useState(false);

  // Client-only redirect decision (not rendered output), so it can read
  // localStorage directly without the SSR-hydration gating useLocalData
  // applies to what actually renders.
  useEffect(() => {
    if (!getCurrentUser()) router.replace("/login");
  }, [user, router]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const saved = saveProfile(user.id, {
      age: Number(age),
      sex,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      activityLevel,
      goal,
      injuryNotes,
      backInjuryFlag,
    });
    setProfile(saved);
    setStep(2);
  }

  if (!user) return null;

  if (step === 2 && profile) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-accent">
          Welcome, {user.name.split(" ")[0]}
        </p>
        <h1 className="mt-2 text-center font-display text-2xl font-bold uppercase tracking-wide">
          Your daily targets
        </h1>

        <div className="mt-8 grid grid-cols-2 gap-3">
          <StatCard label="BMR" value={profile.bmr} unit="kcal" />
          <StatCard label="TDEE" value={profile.tdee} unit="kcal" />
          <StatCard label="Calorie target" value={profile.calorieTarget} unit="kcal" wide />
          <StatCard label="Protein target" value={profile.proteinTargetG} unit="g" wide />
        </div>

        <p className="mt-4 text-center text-xs text-text-muted">
          Estimated with the Mifflin-St Jeor formula. Recalculate anytime from your profile.
        </p>

        <Button size="lg" className="mt-8 w-full" onClick={() => router.replace("/dashboard")}>
          Go to dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-sm px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Step 1 of 1</p>
      <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-wide">Build your profile</h1>
      <p className="mt-1 text-sm text-text-secondary">
        We use this to estimate your calorie and protein targets, and to flag exercises that need caution.
      </p>

      <form onSubmit={handleSubmit} className="mt-8">
        <div className="grid grid-cols-2 gap-3">
          <FieldGroup>
            <Label htmlFor="age">Age</Label>
            <Input id="age" type="number" min={13} max={100} value={age} onChange={(e) => setAge(e.target.value)} required />
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="sex">Sex</Label>
            <Select id="sex" value={sex} onChange={(e) => setSex(e.target.value as Sex)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </Select>
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="height">Height (cm)</Label>
            <Input
              id="height"
              type="number"
              min={100}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              required
            />
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="weight">Weight (kg)</Label>
            <Input
              id="weight"
              type="number"
              min={30}
              max={300}
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              required
            />
          </FieldGroup>
        </div>

        <FieldGroup>
          <Label>Activity level</Label>
          <div className="grid grid-cols-2 gap-2">
            {ACTIVITY_OPTIONS.map((opt) => (
              <OptionTile
                key={opt.value}
                selected={activityLevel === opt.value}
                label={opt.label}
                hint={opt.hint}
                onClick={() => setActivityLevel(opt.value)}
              />
            ))}
          </div>
        </FieldGroup>

        <FieldGroup>
          <Label>Goal</Label>
          <div className="grid grid-cols-2 gap-2">
            {GOAL_OPTIONS.map((opt) => (
              <OptionTile
                key={opt.value}
                selected={goal === opt.value}
                label={opt.label}
                hint={opt.hint}
                onClick={() => setGoal(opt.value)}
              />
            ))}
          </div>
        </FieldGroup>

        <FieldGroup>
          <Label htmlFor="injuries">Injury notes (optional)</Label>
          <Textarea
            id="injuries"
            value={injuryNotes}
            onChange={(e) => setInjuryNotes(e.target.value)}
            placeholder="e.g. lower back strain in 2023, healed but occasionally tight"
          />
        </FieldGroup>

        <label className="mb-6 flex cursor-pointer items-start gap-3 rounded-lg border border-border-strong bg-bg-raised p-3.5">
          <input
            type="checkbox"
            checked={backInjuryFlag}
            onChange={(e) => setBackInjuryFlag(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          />
          <span className="text-sm">
            <span className="font-semibold">Avoid high spinal-load exercises</span>
            <span className="block text-text-secondary">
              Flags deadlifts, heavy barbell rows, standing overhead press, and other high spinal-load
              movements as &ldquo;use caution&rdquo; in the exercise library.
            </span>
          </span>
        </label>

        <Button type="submit" size="lg" className="w-full">
          Calculate my targets
        </Button>
      </form>
    </div>
  );
}

