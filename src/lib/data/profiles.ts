import { createClient } from "@/lib/supabase/client";
import type { ActivityLevel, Goal, Profile, Sex } from "../types";
import { calculateTargets } from "../calc";
import type { Database } from "@/lib/supabase/types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export interface ProfileInput {
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  injuryNotes: string;
  backInjuryFlag: boolean;
}

function mapRow(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    age: row.age ?? 0,
    sex: (row.sex as Sex) ?? "male",
    heightCm: row.height_cm ?? 0,
    weightKg: row.weight_kg ?? 0,
    activityLevel: (row.activity_level as ActivityLevel) ?? "moderate",
    goal: (row.goal as Goal) ?? "maintenance",
    injuryNotes: row.injury_notes,
    backInjuryFlag: row.back_injury_flag,
    bmr: row.bmr ?? 0,
    tdee: row.tdee ?? 0,
    calorieTarget: row.calorie_target ?? 0,
    proteinTargetG: row.protein_target_g ?? 0,
    onboarded: row.onboarded,
    updatedAt: row.updated_at,
  };
}

// Returns null until onboarding has been completed (mirrors v1's "no
// profile row yet" gate) even though the row itself always exists — the
// handle_new_user trigger creates a bare one (name only) at signup time.
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = createClient();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  if (error || !data || !data.onboarded) return null;
  return mapRow(data);
}

export async function saveProfile(userId: string, input: ProfileInput): Promise<Profile> {
  const targets = calculateTargets(
    input.sex,
    input.weightKg,
    input.heightCm,
    input.age,
    input.activityLevel,
    input.goal
  );

  const supabase = createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({
      age: input.age,
      sex: input.sex,
      height_cm: input.heightCm,
      weight_kg: input.weightKg,
      activity_level: input.activityLevel,
      goal: input.goal,
      injury_notes: input.injuryNotes,
      back_injury_flag: input.backInjuryFlag,
      bmr: targets.bmr,
      tdee: targets.tdee,
      calorie_target: targets.calorieTarget,
      protein_target_g: targets.proteinTargetG,
      onboarded: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) throw error ?? new Error("Failed to save profile");
  return mapRow(data);
}
