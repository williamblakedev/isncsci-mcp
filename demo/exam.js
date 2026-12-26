import { MOTOR_LEVELS, SENSORY_LEVELS, expandLevels } from "../dist/levels.js";

/** The reverse of expandLevels: one score per level becomes the shortest list of ranges. */
export function toRanges(values, levels) {
  const ranges = {};
  for (let start = 0; start < levels.length; ) {
    let end = start;
    while (end + 1 < levels.length && values[levels[end + 1]] === values[levels[start]]) end++;
    const key = start === end ? levels[start] : `${levels[start]}-${levels[end]}`;
    ranges[key] = values[levels[start]];
    start = end + 1;
  }
  return ranges;
}

const side = (motor, lightTouch, pinPrick) => ({ motor, lightTouch, pinPrick });
const both = (scores) => ({ right: scores, left: scores });

// Written the way the MCP tool takes them.
export const EXAMPLES = {
  "No function below T4": {
    ...both(side({ "C5-T1": "5", "L2-S1": "0" }, { "C2-T4": "2", "T5-S4_5": "0" }, { "C2-T4": "2", "T5-S4_5": "0" })),
    voluntaryAnalContraction: "No",
    deepAnalPressure: "No",
  },
  "Sensation spared below C6": {
    ...both(side({ "C5-C6": "5", "C7-S1": "0" }, { "C2-C6": "2", "C7-S4_5": "1" }, { "C2-C6": "2", "C7-S4_5": "0" })),
    voluntaryAnalContraction: "No",
    deepAnalPressure: "Yes",
  },
  "Arms weaker than legs": {
    ...both(side({ C5: "4", "C6-T1": "2", "L2-S1": "4" }, { "C2-C4": "2", "C5-S4_5": "1" }, { "C2-C4": "2", "C5-S4_5": "1" })),
    voluntaryAnalContraction: "Yes",
    deepAnalPressure: "Yes",
  },
  "Different on each side": {
    right: side({ "C5-T1": "5", "L2-S1": "1" }, { "C2-T8": "2", "T9-S4_5": "1" }, { "C2-S4_5": "2" }),
    left: side({ "C5-S1": "5" }, { "C2-S4_5": "2" }, { "C2-T8": "2", "T9-S4_5": "0" }),
    voluntaryAnalContraction: "Yes",
    deepAnalPressure: "Yes",
  },
  "Everything normal": {
    ...both(side({ "C5-S1": "5" }, { "C2-S4_5": "2" }, { "C2-S4_5": "2" })),
    voluntaryAnalContraction: "Yes",
    deepAnalPressure: "Yes",
  },
};

const eachColumn = (exam, convert) => {
  const convertSide = (s) => ({
    ...s,
    motor: convert(s.motor, MOTOR_LEVELS),
    lightTouch: convert(s.lightTouch, SENSORY_LEVELS),
    pinPrick: convert(s.pinPrick, SENSORY_LEVELS),
  });
  return { ...exam, right: convertSide(exam.right), left: convertSide(exam.left) };
};

export const expandExam = (exam) => eachColumn(exam, (scores, levels) => expandLevels(scores, levels, "").values);
export const compactExam = (exam) => eachColumn(exam, toRanges);
