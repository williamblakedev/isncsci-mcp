import { ALGORITHM, classify } from "../dist/classify.js";
import { MOTOR_LEVELS, SENSORY_LEVELS } from "../dist/levels.js";
import { EXAMPLES, compactExam, expandExam } from "./exam.js";

const MOTOR = ["5", "4", "3", "2", "1", "0", "NT", "4*", "3*", "2*", "1*", "0*", "NT*", "4**", "3**", "2**", "1**", "0**", "NT**"];
const SENSORY = ["2", "1", "0", "NT", "1*", "0*", "NT*", "1**", "0**", "NT**"];
const NAMES = { motor: "motor", lightTouch: "light touch", pinPrick: "pin prick" };
const COLUMNS = [
  ["right", "motor"], ["right", "lightTouch"], ["right", "pinPrick"], null,
  ["left", "lightTouch"], ["left", "pinPrick"], ["left", "motor"],
];
const GRADES = {
  A: "Complete injury",
  B: "Sensory incomplete",
  C: "Motor incomplete",
  D: "Motor incomplete",
  E: "Normal",
};

const $ = (id) => document.getElementById(id);
const shown = (level) => level.replace("S4_5", "S4-5");
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const option = (value, label = value) => el("option", { value, textContent: label });

let exam;
const selects = [];

function paint(select, value) {
  select.value = value;
  const number = Number.parseInt(value, 10);
  select.dataset.fill = Number.isNaN(number) ? "nt" : Math.round((number / (select.dataset.type === "motor" ? 5 : 2)) * 4);
}

function buildTable() {
  for (const level of SENSORY_LEVELS) {
    const row = el("tr");
    for (const column of COLUMNS) {
      if (!column) {
        row.append(el("th", { scope: "row", textContent: shown(level) }));
        continue;
      }
      const [side, type] = column;
      const levels = type === "motor" ? MOTOR_LEVELS : SENSORY_LEVELS;
      const cell = el("td");
      if (levels.includes(level)) {
        const select = el("select", {}, ...(type === "motor" ? MOTOR : SENSORY).map((v) => option(v)));
        select.setAttribute("aria-label", `${side === "right" ? "Right" : "Left"} ${NAMES[type]} ${shown(level)}`);
        select.dataset.type = type;
        select.addEventListener("change", () => {
          const from = levels.indexOf(level);
          const changed = $("fill").checked ? levels.slice(from) : [level];
          for (const l of changed) exam[side][type][l] = select.value;
          edited();
        });
        selects.push({ select, side, type, level });
        cell.append(select);
      }
      row.append(cell);
    }
    $("scores").append(row);
  }
}

function render() {
  for (const { select, side, type, level } of selects) paint(select, exam[side][type][level]);
  $("vac").value = exam.voluntaryAnalContraction;
  $("dap").value = exam.deepAnalPressure;
  for (const side of ["right", "left"]) {
    $(`nonkey-${side}`).value = exam[side].lowestNonKeyMuscleWithMotorFunction ?? "";
  }

  const input = compactExam(exam);
  $("request").textContent = JSON.stringify(input, null, 2);
  const { classification: c, totals: t } = classify(input);

  const grade = c.ASIAImpairmentScale;
  $("grade").textContent = grade.replace(/,/g, ", ");
  // Anything but a single letter (a list of possible grades, or ND) needs a smaller size.
  $("grade").classList.toggle("long", grade.length > 2);
  const meaning =
    GRADES[grade.replace(/\*/g, "")] ?? (grade.includes("ND") ? "Can't be determined from these scores" : "More than one grade is possible");
  // A star on the grade means it relies on scores marked as not caused by the spinal cord injury.
  $("meaning").textContent = !grade.includes("*")
    ? meaning
    : grade === "E*"
      ? "Normal, apart from impairment not caused by the spinal cord injury"
      : `${meaning}. The star means some impairment was marked as not caused by the spinal cord injury.`;
  // Untested scores can leave many possible levels. The table below still lists them all.
  const levels = c.neurologicalLevelOfInjury.split(",");
  const nli = levels.length > 3 ? `${levels.length} possible` : levels.join(", ").replace("INT", "Intact");
  $("nli").textContent = nli;
  $("bar").textContent = `Grade ${$("grade").textContent}. Level: ${nli}`;

  const list = (value) => (value || "None").replace(/,/g, ", ");
  const rows = [
    ...(levels.length > 3 ? [["Possible levels of injury", c.neurologicalLevelOfInjury]] : []),
    ["Sensory level", c.neurologicalLevels.sensoryRight, c.neurologicalLevels.sensoryLeft],
    ["Motor level", c.neurologicalLevels.motorRight, c.neurologicalLevels.motorLeft],
    ["Sensory ZPP", c.zoneOfPartialPreservations.sensoryRight, c.zoneOfPartialPreservations.sensoryLeft],
    ["Motor ZPP", c.zoneOfPartialPreservations.motorRight, c.zoneOfPartialPreservations.motorLeft],
    ["Arm motor score", t.right.upperExtremity, t.left.upperExtremity],
    ["Leg motor score", t.right.lowerExtremity, t.left.lowerExtremity],
    ["Light touch score", t.right.lightTouch, t.left.lightTouch],
    ["Pin prick score", t.right.pinPrick, t.left.pinPrick],
  ];
  $("details").replaceChildren(
    ...rows.map(([name, right, left]) =>
      el("tr", {}, el("th", { scope: "row", textContent: name }), ...(left === undefined
        ? [el("td", { colSpan: 2, textContent: list(right) })]
        : [el("td", { textContent: list(right) }), el("td", { textContent: list(left) })])),
    ),
  );
}

function edited() {
  $("example").value = "";
  render();
}

function load(name) {
  exam = expandExam(structuredClone(EXAMPLES[name]));
  $("example").value = name;
  render();
}

function copyButton(id, source) {
  const button = $(id);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($(source).textContent);
      button.textContent = "Copied";
    } catch {
      button.textContent = "Couldn't copy";
    }
    setTimeout(() => (button.textContent = "Copy"), 1500);
  });
}

buildTable();
$("example").append(...Object.keys(EXAMPLES).map((name) => option(name)));
$("example").addEventListener("change", () => load($("example").value));
for (const [id, field] of [["vac", "voluntaryAnalContraction"], ["dap", "deepAnalPressure"]]) {
  $(id).append(option("Yes"), option("No"), option("NT", "Not tested"));
  $(id).addEventListener("change", () => {
    exam[field] = $(id).value;
    edited();
  });
}
for (const side of ["right", "left"]) {
  const select = $(`nonkey-${side}`);
  select.append(option("", "None recorded"), ...MOTOR_LEVELS.map((l) => option(l)));
  select.addEventListener("change", () => {
    exam[side].lowestNonKeyMuscleWithMotorFunction = select.value || undefined;
    edited();
  });
}
copyButton("copy-request", "request");
copyButton("copy-install", "install");
$("version").textContent = `${ALGORITHM.name} ${ALGORITHM.version}`;
load(Object.keys(EXAMPLES)[0]);
