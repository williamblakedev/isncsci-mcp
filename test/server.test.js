import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { MOTOR_LEVELS, SENSORY_LEVELS, expandLevels } from "../dist/levels.js";

// These run the built server over stdio, the same way an MCP client does.
const client = new Client({ name: "test", version: "0" });
before(() =>
  client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("../dist/index.js", import.meta.url))],
    }),
  ),
);
after(() => client.close());

const exam = (side, anal) => ({
  right: structuredClone(side),
  left: structuredClone(side),
  voluntaryAnalContraction: anal,
  deepAnalPressure: anal,
});
const call = (args) => client.callTool({ name: "classify_exam", arguments: args });

const normal = { motor: { "C5-S1": "5" }, lightTouch: { "C2-S4_5": "2" }, pinPrick: { "C2-S4_5": "2" } };
const t4 = {
  motor: { "C5-T1": "5", "L2-S1": "0" },
  lightTouch: { "C2-T4": "2", "T5-S4_5": "0" },
  pinPrick: { "C2-T4": "2", "T5-S4_5": "0" },
};

test("normal exam is grade E with full totals", async () => {
  const { structuredContent: r } = await call(exam(normal, "Yes"));
  assert.equal(r.classification.ASIAImpairmentScale, "E");
  assert.equal(r.classification.neurologicalLevelOfInjury, "INT");
  assert.equal(r.totals.upperExtremity, "50");
  assert.equal(r.totals.lowerExtremity, "50");
  assert.equal(r.totals.lightTouch, "112");
});

test("the result names the algorithm version that is pinned and installed", async () => {
  const require = createRequire(import.meta.url);
  const installed = require("isncsci/package.json").version;
  const { structuredContent: r } = await call(exam(normal, "Yes"));
  assert.deepEqual(r.algorithm, { name: "isncsci", version: installed });
  assert.equal(require("../package.json").dependencies.isncsci, installed);
});

test("no function below T4 is T4, grade A", async () => {
  const { structuredContent: r } = await call(exam(t4, "No"));
  assert.equal(r.classification.neurologicalLevelOfInjury, "T4");
  assert.equal(r.classification.ASIAImpairmentScale, "A");
  assert.equal(r.classification.injuryComplete, "C");
  assert.equal(r.totals.lowerExtremity, "0");
});

test("the same T4 exam with sacral sensation is grade B", async () => {
  const input = exam(t4, "No");
  input.deepAnalPressure = "Yes";
  const { structuredContent: r } = await call(input);
  assert.equal(r.classification.ASIAImpairmentScale, "B");
  assert.equal(r.classification.injuryComplete, "I");
});

test("ranges and one score per level give the same answer", async () => {
  const each = (levels, range) => expandLevels(range, levels, "x").values;
  const long = {
    motor: each(MOTOR_LEVELS, t4.motor),
    lightTouch: each(SENSORY_LEVELS, t4.lightTouch),
    pinPrick: each(SENSORY_LEVELS, t4.pinPrick),
  };
  assert.equal(Object.keys(long.lightTouch).length, 28);
  const [a, b] = await Promise.all([call(exam(long, "No")), call(exam(t4, "No"))]);
  assert.deepEqual(a.structuredContent, b.structuredContent);
});

test("a missing level is refused, not defaulted", async () => {
  const input = exam(t4, "No");
  input.left.pinPrick = { "C2-T4": "2", "T6-S4_5": "0" };
  const r = await call(input);
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /left\.pinPrick: no score for T5\./);
});

test("overlaps, unknown levels, reversed ranges and bad scores are refused", async () => {
  const cases = [
    [{ "C2-T4": "2", "T4-S4_5": "0" }, /T4 is scored more than once/],
    [{ "C1-S4_5": "2" }, /"C1-S4_5" is not a level or range/],
    [{ "S4_5-C2": "2" }, /runs upwards/],
    [{ "C2-S4_5": "3" }, /./],
  ];
  for (const [lightTouch, message] of cases) {
    const input = exam(normal, "Yes");
    input.right.lightTouch = lightTouch;
    const r = await call(input);
    assert.equal(r.isError, true);
    assert.match(r.content[0].text, message);
  }
});

test("a side's field placed at the top level is refused, because it changes the grade", async () => {
  const input = exam(t4, "No");
  input.deepAnalPressure = "Yes";
  const misplaced = await call({ ...input, lowestNonKeyMuscleWithMotorFunction: "S1" });
  assert.equal(misplaced.isError, true);
  assert.match(misplaced.content[0].text, /lowestNonKeyMuscleWithMotorFunction/);

  input.right.lowestNonKeyMuscleWithMotorFunction = "S1";
  const { structuredContent: r } = await call(input);
  assert.equal(r.classification.ASIAImpairmentScale, "C");
});

test('"S4-5" is read as the last segment, alone or ending a range', () => {
  assert.equal(expandLevels({ "C2-S3": "2", "S4-5": "0" }, SENSORY_LEVELS, "x").values.S4_5, "0");
  assert.deepEqual(expandLevels({ "C2-S4-5": "2" }, SENSORY_LEVELS, "x").errors, []);
});

test("whole numbers are read like their text, and other values are refused", async () => {
  const asNumbers = { motor: { "C5-S1": 5 }, lightTouch: { "C2-S4_5": 2 }, pinPrick: { "C2-S4_5": 2 } };
  const [a, b] = await Promise.all([call(exam(asNumbers, "Yes")), call(exam(normal, "Yes"))]);
  assert.deepEqual(a.structuredContent, b.structuredContent);

  for (const score of [2.5, -1, 6, null, true]) {
    const input = exam(normal, "Yes");
    input.right.motor = { "C5-S1": score };
    const r = await call(input);
    assert.equal(r.isError, true, `motor score ${score}`);
    assert.match(r.content[0].text, /Not a motor score/);
  }

  for (const score of [3, 1.5, null, "nt"]) {
    const input = exam(normal, "Yes");
    input.right.pinPrick = { "C2-S4_5": score };
    const r = await call(input);
    assert.equal(r.isError, true, `sensory score ${score}`);
    assert.match(r.content[0].text, /Not a sensory score/);
  }
});
