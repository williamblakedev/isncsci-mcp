import "./strict.js";
import { ALGORITHM, classify } from "../dist/classify.js";
import { MOTOR_LEVELS, SENSORY_LEVELS } from "../dist/levels.js";
import { NERVES, SKIN } from "./body.js";
import { EXAMPLES, compactExam, expandExam } from "./exam.js";

const MOTOR = ["5", "4", "3", "2", "1", "0", "NT", "4*", "3*", "2*", "1*", "0*", "NT*", "4**", "3**", "2**", "1**", "0**", "NT**"];
const SENSORY = ["2", "1", "0", "NT", "1*", "0*", "NT*", "1**", "0**", "NT**"];
const NAMES = { motor: "motor", lightTouch: "light touch", pinPrick: "pin prick" };
const COLUMNS = [
  ["right", "motor"], ["right", "lightTouch"], ["right", "pinPrick"], null,
  ["left", "lightTouch"], ["left", "pinPrick"], ["left", "motor"],
];
const MUSCLES = {
  C5: "elbow flexors", C6: "wrist extensors", C7: "elbow extensors", C8: "finger flexors", T1: "little finger abductors",
  L2: "hip flexors", L3: "knee extensors", L4: "ankle dorsiflexors", L5: "long toe extensors", S1: "ankle plantar flexors",
};
// Where the exam tests touch and pin prick for each level, from ASIA's Key Sensory Points guide, in plain words.
const PLACES = {
  C2: "behind the ear", C3: "hollow above the collarbone", C4: "top of the shoulder", C5: "outer side of the elbow crease", C6: "back of the thumb",
  C7: "back of the middle finger", C8: "back of the little finger", T1: "inner side of the elbow crease", T2: "top of the armpit", T3: "third rib space",
  T4: "level with the nipples", T5: "halfway from nipples to foot of breastbone", T6: "level with the foot of the breastbone",
  T7: "a quarter of the way from breastbone to navel", T8: "halfway from breastbone to navel", T9: "three quarters of the way from breastbone to navel",
  T10: "level with the navel", T11: "halfway from navel to groin crease", T12: "middle of the groin crease", L1: "halfway between the T12 and L2 points",
  L2: "inner front of the mid thigh", L3: "inner side of the knee", L4: "inner ankle bone", L5: "top of the foot, at the third toe joint",
  S1: "outer side of the heel", S2: "back of the knee", S3: "sitting bone", S4_5: "beside the anus",
};
const COMPLETE = { C: "Complete", I: "Incomplete" };
const GRADES = {
  A: "Complete injury",
  B: "Sensory incomplete",
  C: "Motor incomplete",
  D: "Motor incomplete",
  E: "Normal ISNCSCI",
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
const cord = [];
const nerves = [];
const svg = (tag, attributes) => {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
};
const CORD_TOP = -3;
const lit = svg("line", { class: "lit", x1: 0, x2: 0, y1: CORD_TOP, y2: CORD_TOP });
const maybe = svg("line", { class: "maybe", x1: 0, x2: 0, y1: CORD_TOP, y2: CORD_TOP });
// Short, so it can't seem to point at a row of the sheet, where the levels are spaced differently.
const cut = svg("line", { id: "cut", x1: -3, x2: 3 });

function paint(select, value) {
  select.value = value;
  const number = Number.parseInt(value, 10);
  select.dataset.fill = Number.isNaN(number) ? "nt" : Math.round((number / (select.dataset.type === "motor" ? 5 : 2)) * 4);
}

/** The body, facing you, so its right side is on the left like the sheet's. */
function buildBody() {
  const body = $("body");
  body.append(svg("path", { class: "skin", d: SKIN }), svg("line", { class: "cord-line", x1: 0, x2: 0, y1: CORD_TOP, y2: 103 }), maybe, lit);
  for (const level of SENSORY_LEVELS) {
    const { y, point } = NERVES[level];
    body.append(svg("line", { class: "bone", x1: -0.9, x2: 0.9, y1: y, y2: y }));
    for (const side of ["right", "left"]) {
      const group = svg("g", { class: "nerve", "data-level": level });
      group.append(svg("path", { d: NERVES[level][side] }), svg("circle", { cx: side === "right" ? -point[0] : point[0], cy: point[1], r: 0.55 }));
      nerves.push({ group, side, level });
      body.append(group);
    }
  }
  body.append(cut);
}

/** Say what the level being pointed at or edited is, and pick it out on the body. */
const at = {};
function point(change) {
  const { hovered, focused } = Object.assign(at, change);
  const level = hovered ?? focused;
  for (const n of nerves) n.group.toggleAttribute("data-at", n.level === level);
  const text = level && `${shown(level)}: ${PLACES[level]}${MUSCLES[level] ? `, ${MUSCLES[level]}` : ""}`;
  $("where").textContent = text ?? "Brighter means more feeling";
  // On phones the body has scrolled away by the time you're in the sheet, so the bar says it too.
  $("bar-where").textContent = text ?? "";
}

function buildTable() {
  for (const level of SENSORY_LEVELS) {
    const row = el("tr");
    row.addEventListener("focusin", () => point({ focused: level }));
    row.addEventListener("focusout", () => point({ focused: undefined }));
    row.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && point({ hovered: level }));
    row.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && point({ hovered: undefined }));
    for (const column of COLUMNS) {
      if (!column) {
        const cell = el("th", { scope: "row", className: "level" }, el("span", { textContent: shown(level) }), el("span", { textContent: shown(level), ariaHidden: "true" }));
        cord.push(cell);
        row.append(cell);
        continue;
      }
      const [side, type] = column;
      const levels = type === "motor" ? MOTOR_LEVELS : SENSORY_LEVELS;
      const cell = el("td");
      if (levels.includes(level)) {
        const select = el("select", {}, ...(type === "motor" ? MOTOR : SENSORY).map((v) => option(v)));
        select.setAttribute("aria-label", `${side === "right" ? "Right" : "Left"} ${NAMES[type]} ${shown(level)}, ${(type === "motor" ? MUSCLES : PLACES)[level]}`);
        select.dataset.type = type;
        // Arrow keys change the score at every step. Coming back to where it was puts the levels below back too.
        let before = {};
        select.addEventListener("focus", () => (before = { ...exam[side][type] }));
        select.addEventListener("change", () => {
          const from = levels.indexOf(level);
          const changed = $("fill").checked ? levels.slice(from) : [level];
          const back = select.value === before[level];
          for (const l of changed) exam[side][type][l] = back ? before[l] : select.value;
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

/** How many levels of the cord are lit for one level of injury. Above C2 none are. */
function litTo(level) {
  const name = level.replace(/\*/g, "");
  return name === "INT" ? cord.length : name === "C1" ? 0 : SENSORY_LEVELS.indexOf(name) + 1;
}

/** Light the cord down to the injury. With several levels possible, the stretch in doubt stays dim. */
function drawCord(levels) {
  const ends = levels.map(litTo);
  const first = Math.min(...ends);
  const last = Math.max(...ends);
  cord.forEach((cell, i) => {
    cell.dataset.lit = i < first ? "on" : i < last ? "maybe" : "off";
    cell.toggleAttribute("data-end", i === first - 1 && first < cord.length);
  });
  $("page").toggleAttribute("data-whole", first === cord.length);
  // Halfway to the next level, where the cord on the body stops too.
  const y = SENSORY_LEVELS.map((level) => NERVES[level].y);
  const after = (n) => (n === 0 ? y[0] - 0.5 : n === y.length ? 103 : (y[n - 1] + y[n]) / 2);
  lit.setAttribute("y2", after(first));
  maybe.setAttribute("y2", after(last));
  cut.setAttribute("y1", after(first));
  cut.setAttribute("y2", after(first));
  cut.toggleAttribute("hidden", first === cord.length);
}

/** Colour each nerve by what's felt there, touch and pin prick together. */
function drawFeeling() {
  for (const { group, side, level } of nerves) {
    const scores = [exam[side].lightTouch[level], exam[side].pinPrick[level]].map((score) => Number.parseInt(score, 10));
    group.dataset.feel = scores.some(Number.isNaN) ? "nt" : scores[0] + scores[1];
  }
}

function render() {
  for (const { select, side, type, level } of selects) paint(select, exam[side][type][level]);
  $("vac").value = exam.voluntaryAnalContraction;
  $("dap").value = exam.deepAnalPressure;
  for (const side of ["right", "left"]) {
    $(`nonkey-${side}`).value = exam[side].lowestNonKeyMuscleWithMotorFunction ?? "";
  }

  drawFeeling();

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
  $("nli").classList.toggle("long", nli.length > 3);
  drawCord(levels);
  $("bar-result").textContent = `Grade ${$("grade").textContent}. Level: ${nli}`;

  const list = (value) => (value || "None").replace(/,/g, ", ");
  const rows = [
    ...(levels.length > 3 ? [["Possible levels of injury", c.neurologicalLevelOfInjury]] : []),
    // In the order the exam works them out.
    ["Sensory level", c.neurologicalLevels.sensoryRight, c.neurologicalLevels.sensoryLeft],
    ["Motor level", c.neurologicalLevels.motorRight, c.neurologicalLevels.motorLeft],
    ["Complete or incomplete", list(c.injuryComplete.replace(/[CI](?![A-Z])/g, (letter) => COMPLETE[letter]))],
    ["Sensory ZPP", c.zoneOfPartialPreservations.sensoryRight, c.zoneOfPartialPreservations.sensoryLeft],
    ["Motor ZPP", c.zoneOfPartialPreservations.motorRight, c.zoneOfPartialPreservations.motorLeft],
    ["Arm motor score", t.right.upperExtremity, t.left.upperExtremity, t.upperExtremity],
    ["Leg motor score", t.right.lowerExtremity, t.left.lowerExtremity, t.lowerExtremity],
    ["Light touch score", t.right.lightTouch, t.left.lightTouch, t.lightTouch],
    ["Pin prick score", t.right.pinPrick, t.left.pinPrick, t.pinPrick],
  ];
  $("details").replaceChildren(
    ...rows.map(([name, right, left, total]) =>
      el("tr", {}, el("th", { scope: "row", textContent: name }), ...(left === undefined
        ? [el("td", { colSpan: 3, textContent: list(right) })]
        : [el("td", { textContent: list(right) }), el("td", { textContent: list(left) }), el("td", { textContent: total === undefined ? "" : list(total) })])),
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

buildBody();
buildTable();
point();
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
const menu = $("menu");
const showMenu = (open) => {
  menu.closest("header").toggleAttribute("data-open", open);
  menu.setAttribute("aria-expanded", open);
  menu.textContent = open ? "Close" : "Menu";
  document.documentElement.style.overflowY = open ? "hidden" : "";
};
menu.addEventListener("click", () => showMenu(menu.getAttribute("aria-expanded") !== "true"));
menu.closest("nav").addEventListener("click", (e) => e.target.closest("a") && showMenu(false));
addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || menu.getAttribute("aria-expanded") !== "true") return;
  showMenu(false);
  menu.focus();
});
// Tabbing out of the open menu, or widening the window, closes it.
menu.closest("nav").addEventListener("focusout", (e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && showMenu(false));
matchMedia("(min-width: 768px)").addEventListener("change", () => showMenu(false));

copyButton("copy-request", "request");
copyButton("copy-install", "install");
$("version").textContent = `${ALGORITHM.name} ${ALGORITHM.version}`;
load(Object.keys(EXAMPLES)[0]);
