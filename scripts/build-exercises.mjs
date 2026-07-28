// One-time (re-runnable) fetch + transform of the exercises-dataset repo into
// a slim JSON bundle the app ships directly, instead of every client
// re-downloading a 17MB, 12-locale JSON blob from GitHub on every load.
import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE_URL =
  "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json";
const OUT_PATH = fileURLToPath(new URL("../src/data/exercises.json", import.meta.url));

const HIGH_SPINAL_LOAD_RULES = [
  (e) => /deadlift/i.test(e.name),
  (e) => /good morning/i.test(e.name),
  (e) => /\b(clean|snatch)\b/i.test(e.name),
  (e) =>
    /\brow\b/i.test(e.name) &&
    /barbell/i.test(e.equipment) &&
    !/(seated|chest.?support|machine)/i.test(e.name),
  (e) =>
    /(overhead|military) press/i.test(e.name) &&
    /barbell/i.test(e.equipment) &&
    !/seated/i.test(e.name),
  (e) =>
    e.category === "waist" &&
    ["barbell", "olympic barbell", "ez barbell", "weighted", "medicine ball"].includes(
      e.equipment
    ),
  (e) => /(hyperextension|back extension)/i.test(e.name) && e.equipment !== "body weight",
];

function isHighSpinalLoad(exercise) {
  return HIGH_SPINAL_LOAD_RULES.some((rule) => rule(exercise));
}

async function main() {
  console.log(`Fetching ${SOURCE_URL} ...`);
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`Failed to fetch dataset: ${res.status}`);
  const raw = await res.json();
  console.log(`Fetched ${raw.length} exercises.`);

  const slim = raw.map((e) => ({
    id: e.id,
    name: e.name,
    muscleGroup: e.category,
    target: e.target,
    equipment: e.equipment,
    gifUrl: e.gif_url,
    backSafe: !isHighSpinalLoad(e),
  }));

  await mkdir(dirname(OUT_PATH), { recursive: true });
  await writeFile(OUT_PATH, JSON.stringify(slim), "utf-8");
  console.log(`Wrote ${slim.length} exercises to ${OUT_PATH}`);
  console.log(`Flagged ${slim.filter((e) => !e.backSafe).length} as caution (high spinal load).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
