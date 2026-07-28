import { readTable, writeTable } from "../storage";
import type { ActivityLevel, Goal, Profile, Sex } from "../types";
import { calculateTargets } from "../calc";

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

export function getProfile(userId: string): Profile | null {
  const profiles = readTable<Profile>("profiles");
  return profiles.find((p) => p.userId === userId) ?? null;
}

export function saveProfile(userId: string, input: ProfileInput): Profile {
  const targets = calculateTargets(
    input.sex,
    input.weightKg,
    input.heightCm,
    input.age,
    input.activityLevel,
    input.goal
  );
  const profile: Profile = {
    userId,
    ...input,
    ...targets,
    updatedAt: new Date().toISOString(),
  };
  const profiles = readTable<Profile>("profiles");
  const next = [...profiles.filter((p) => p.userId !== userId), profile];
  writeTable("profiles", next);
  return profile;
}
