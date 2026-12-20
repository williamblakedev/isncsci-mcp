export const SENSORY_LEVELS = [
  "C2", "C3", "C4", "C5", "C6", "C7", "C8",
  "T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12",
  "L1", "L2", "L3", "L4", "L5",
  "S1", "S2", "S3", "S4_5",
] as const;

export const MOTOR_LEVELS = ["C5", "C6", "C7", "C8", "T1", "L2", "L3", "L4", "L5", "S1"] as const;

export type Expanded = { values: Record<string, string>; errors: string[] };

/**
 * Turns compact scores like {"C2-T4": "2", "T5-S4_5": "0"} into one value per level.
 * Nothing is defaulted: a gap or an overlap is an error, because a guessed score
 * would still produce a confident-looking classification.
 */
export function expandLevels(
  input: Record<string, string>,
  levels: readonly string[],
  label: string,
): Expanded {
  const values: Record<string, string> = {};
  const errors: string[] = [];

  for (const [key, value] of Object.entries(input)) {
    // "S4-5" is how clinicians write the last segment; it isn't a range.
    const parts = key.toUpperCase().replace(/\s/g, "").replace(/S4-5$/, "S4_5").split("-");
    const start = levels.indexOf(parts[0] ?? "");
    const end = levels.indexOf(parts[parts.length - 1] ?? "");

    if (parts.length > 2 || start === -1 || end === -1) {
      errors.push(`${label}: "${key}" is not a level or range. Levels: ${levels.join(", ")}.`);
      continue;
    }
    if (start > end) {
      errors.push(`${label}: "${key}" runs upwards. Write the higher level first.`);
      continue;
    }
    for (const level of levels.slice(start, end + 1)) {
      if (level in values) errors.push(`${label}: ${level} is scored more than once.`);
      values[level] = value;
    }
  }

  const missing = levels.filter((level) => !(level in values));
  if (missing.length > 0) {
    errors.push(`${label}: no score for ${missing.join(", ")}. Use "NT" if a level was not tested.`);
  }
  return { values, errors };
}
