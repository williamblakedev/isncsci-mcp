import { ISNCSCI, type Exam } from "isncsci";
import * as z from "zod";
import { MOTOR_LEVELS, SENSORY_LEVELS, expandLevels } from "./levels.js";

// Clients often send 5 instead of "5", so whole numbers are read as their text. Nothing else is converted.
const score = <const T extends readonly [string, ...string[]]>(values: T, error: string) =>
  z.preprocess((value) => (typeof value === "number" ? String(value) : value), z.enum(values, { error }));

const motorScore = score(
  [
    "0", "1", "2", "3", "4", "5",
    "0*", "1*", "2*", "3*", "4*",
    "0**", "1**", "2**", "3**", "4**",
    "NT", "NT*", "NT**",
  ],
  "Not a motor score. Use 0-5 or NT; * or ** may follow 0-4 or NT.",
);
const sensoryScore = score(
  ["0", "1", "2", "0*", "1*", "0**", "1**", "NT", "NT*", "NT**"],
  "Not a sensory score. Use 0-2 or NT; * or ** may follow 0, 1 or NT.",
);
const observation = z.enum(["Yes", "No", "NT"]);

const side = z.strictObject({
  motor: z
    .record(z.string(), motorScore)
    .describe('Key muscle scores for C5-T1 and L2-S1, by level or range, e.g. {"C5-T1": "5", "L2-S1": "0"}'),
  lightTouch: z
    .record(z.string(), sensoryScore)
    .describe('Light touch scores for C2 to S4_5, by level or range, e.g. {"C2-T4": "2", "T5-S4_5": "0"}'),
  pinPrick: z.record(z.string(), sensoryScore).describe("Pin prick scores, same format as lightTouch"),
  lowestNonKeyMuscleWithMotorFunction: z
    .enum(MOTOR_LEVELS)
    .optional()
    .describe("Only if the examiner recorded one"),
});

// Strict, so a misplaced field is an error and not silently dropped: losing one can change the grade.
export const examInput = z.strictObject({
  right: side.describe("Right side of the body"),
  left: side.describe("Left side of the body"),
  voluntaryAnalContraction: observation,
  deepAnalPressure: observation,
});
export type ExamInput = z.infer<typeof examInput>;

const perSide = z.object({
  sensoryRight: z.string(),
  sensoryLeft: z.string(),
  motorRight: z.string(),
  motorLeft: z.string(),
});
const sideTotals = z.object({
  upperExtremity: z.string(),
  lowerExtremity: z.string(),
  lightTouch: z.string(),
  pinPrick: z.string(),
  motor: z.string(),
});

// Must match the exact version pinned in package.json (tested). A constant, so the browser demo can use this file too.
export const ALGORITHM = { name: "isncsci", version: "2.0.6" };

export const resultOutput = {
  algorithm: z
    .object({ name: z.string(), version: z.string() })
    .describe("The npm package and version that produced this result"),
  classification: z.object({
    neurologicalLevels: perSide,
    neurologicalLevelOfInjury: z.string(),
    injuryComplete: z.string().describe("C = complete, I = incomplete"),
    ASIAImpairmentScale: z.string(),
    zoneOfPartialPreservations: perSide,
  }),
  totals: z.object({
    left: sideTotals,
    right: sideTotals,
    upperExtremity: z.string(),
    lowerExtremity: z.string(),
    lightTouch: z.string(),
    pinPrick: z.string(),
  }),
  notice: z.string(),
};
export type ExamResult = z.infer<z.ZodObject<typeof resultOutput>>;

export const NOTICE =
  "For education and software testing only. Not a medical device and not for clinical decisions.";

export class ExamError extends Error {}

export function classify(input: ExamInput): ExamResult {
  const errors: string[] = [];
  const expand = (scores: Record<string, string>, levels: readonly string[], label: string) => {
    const result = expandLevels(scores, levels, label);
    errors.push(...result.errors);
    return result.values;
  };
  const expandSide = (name: "right" | "left") => ({
    motor: expand(input[name].motor, MOTOR_LEVELS, `${name}.motor`),
    lightTouch: expand(input[name].lightTouch, SENSORY_LEVELS, `${name}.lightTouch`),
    pinPrick: expand(input[name].pinPrick, SENSORY_LEVELS, `${name}.pinPrick`),
    lowestNonKeyMuscleWithMotorFunction: input[name].lowestNonKeyMuscleWithMotorFunction,
  });

  const exam = {
    right: expandSide("right"),
    left: expandSide("left"),
    voluntaryAnalContraction: input.voluntaryAnalContraction,
    deepAnalPressure: input.deepAnalPressure,
  };
  if (errors.length > 0) throw new ExamError(errors.join("\n"));

  // Every level is present and every score was checked against the same value lists.
  const { classification, totals } = new ISNCSCI(exam as unknown as Exam);
  return { algorithm: ALGORITHM, classification, totals, notice: NOTICE };
}
