import { createClient } from "@/lib/supabase/client";
import type { WeighIn } from "../types";

function mapRow(row: { id: string; user_id: string; date: string; weight_kg: number }): WeighIn {
  return { id: row.id, userId: row.user_id, date: row.date, weightKg: row.weight_kg };
}

export async function getWeighIns(userId: string): Promise<WeighIn[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("weigh_ins")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: true });
  if (error) throw error;
  return data.map(mapRow);
}

export async function addWeighIn(userId: string, date: string, weightKg: number): Promise<WeighIn> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("weigh_ins")
    .insert({ user_id: userId, date, weight_kg: weightKg })
    .select("*")
    .single();
  if (error || !data) throw error ?? new Error("Failed to add weigh-in");
  return mapRow(data);
}

export async function deleteWeighIn(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("weigh_ins").delete().eq("id", id);
  if (error) throw error;
}
