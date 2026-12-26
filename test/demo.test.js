import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLES, compactExam, expandExam } from "../demo/exam.js";
import { classify, examInput } from "../dist/classify.js";

test("each demo example is a valid exam, and survives expanding and compacting", () => {
  const grades = Object.entries(EXAMPLES).map(([name, exam]) => {
    examInput.parse(exam);
    assert.deepEqual(compactExam(expandExam(exam)), exam, name);
    return classify(exam).classification.ASIAImpairmentScale;
  });
  assert.deepEqual(grades, ["A", "B", "D", "D", "E"]);
});

test("a single changed level is kept when the exam is compacted", () => {
  const exam = expandExam(structuredClone(EXAMPLES["Everything normal"]));
  exam.left.pinPrick.T5 = "1";
  assert.deepEqual(compactExam(exam).left.pinPrick, { "C2-T4": "2", T5: "1", "T6-S4_5": "2" });
});
