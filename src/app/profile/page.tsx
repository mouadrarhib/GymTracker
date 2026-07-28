"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/lib/hooks/useRequireAuth";
import { saveProfile } from "@/lib/data/profiles";
import { logOut } from "@/lib/data/auth";
import type { ActivityLevel, Goal, Profile, Sex } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select, Textarea, FieldGroup } from "@/components/ui/Field";
import { StatCard } from "@/components/ui/StatCard";
import { OptionTile } from "@/components/ui/OptionTile";
import { PageHeader } from "@/components/layout/PageHeader";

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

export default function ProfilePage() {
  const router = useRouter();
  const { loading, user, profile } = useRequireAuth();

  async function handleLogOut() {
    await logOut();
    router.replace("/login");
  }

  if (loading || !profile || !user) return null;

  return (
    <div className="mx-auto max-w-md px-5 pb-10 pt-6">
      <ProfileContent userId={user.id} initialProfile={profile} />

      <button
        onClick={handleLogOut}
        className="mt-8 w-full text-center text-xs font-semibold uppercase tracking-wide text-text-muted hover:text-danger"
      >
        Log out
      </button>
    </div>
  );
}

// Only ever mounted once `profile` has loaded (the parent gates on it), so
// a lazy useState from the prop is safe — and it becomes the local source
// of truth after each save, without re-fetching through useRequireAuth.
function ProfileContent({ userId, initialProfile }: { userId: string; initialProfile: Profile }) {
  const [profile, setProfile] = useState(initialProfile);

  return (
    <>
      <PageHeader title="Profile" subtitle={profile.name} />

      <div className="mb-6 grid grid-cols-2 gap-3">
        <StatCard label="BMR" value={profile.bmr} unit="kcal" />
        <StatCard label="TDEE" value={profile.tdee} unit="kcal" />
        <StatCard label="Calorie target" value={profile.calorieTarget} unit="kcal" wide />
        <StatCard label="Protein target" value={profile.proteinTargetG} unit="g" wide />
      </div>

      <ProfileForm userId={userId} profile={profile} onSaved={setProfile} />
    </>
  );
}

// Only ever mounted once `profile` is loaded (the parent gates on it), so
// lazy useState initializers reading straight from the `profile` prop are
// safe — no effect needed to seed the form from async data.
function ProfileForm({
  userId,
  profile,
  onSaved,
}: {
  userId: string;
  profile: Profile;
  onSaved: (profile: Profile) => void;
}) {
  const [age, setAge] = useState(String(profile.age));
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [weightKg, setWeightKg] = useState(String(profile.weightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [goal, setGoal] = useState<Goal>(profile.goal);
  const [injuryNotes, setInjuryNotes] = useState(profile.injuryNotes);
  const [backInjuryFlag, setBackInjuryFlag] = useState(profile.backInjuryFlag);
  const [savedJustNow, setSavedJustNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const saved = await saveProfile(userId, {
      age: Number(age),
      sex,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      activityLevel,
      goal,
      injuryNotes,
      backInjuryFlag,
    });
    setSubmitting(false);
    onSaved(saved);
    setSavedJustNow(true);
    setTimeout(() => setSavedJustNow(false), 2000);
  }

  return (
    <form onSubmit={handleSubmit}>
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
        <Label htmlFor="injuries">Injury notes</Label>
        <Textarea id="injuries" value={injuryNotes} onChange={(e) => setInjuryNotes(e.target.value)} />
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
            Flags deadlifts, heavy barbell rows, standing overhead press, and similar movements as
            &ldquo;use caution&rdquo; in the exercise library.
          </span>
        </span>
      </label>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {savedJustNow ? "Saved" : "Save & recalculate"}
      </Button>
    </form>
  );
}
