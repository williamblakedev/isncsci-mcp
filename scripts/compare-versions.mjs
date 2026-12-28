// Compares two builds of the ISNCSCI algorithm on seeded, generated exams.
// Usage: node scripts/compare-versions.mjs <old ISNCSCI.js> <new ISNCSCI.js> [seed] [exams]
// Both files are the package's cjs build. The same seed always gives the same exams.
import { createRequire } from "node:module";
import { resolve } from "node:path";
const [oldPath, newPath, seedArg = "1", countArg = "99999"] = process.argv.slice(2);
if (!oldPath || !newPath) {
  console.error("Usage: node scripts/compare-versions.mjs <old ISNCSCI.js> <new ISNCSCI.js> [seed] [exams]");
  process.exit(1);
}
const req = createRequire(import.meta.url);
const A = req(resolve(oldPath)).ISNCSCI,
  B = req(resolve(newPath)).ISNCSCI;
const seed = +seedArg,
  N = +countArg;
let s = (seed * 2654435761) >>> 0;
const rnd = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a) => a[(rnd() * a.length) | 0];
const S = "C2 C3 C4 C5 C6 C7 C8 T1 T2 T3 T4 T5 T6 T7 T8 T9 T10 T11 T12 L1 L2 L3 L4 L5 S1 S2 S3 S4_5".split(
    " ",
  ),
  M = "C5 C6 C7 C8 T1 L2 L3 L4 L5 S1".split(" ");
const suf = (v) => [v, v + "*", v + "**"];
const MS = ["5", ...["4", "3", "2", "1", "0", "NT"].flatMap(suf)],
  SS = ["2", ...["1", "0", "NT"].flatMap(suf)];
const fill = (L, V, k) => Object.fromEntries(L.map((l, i) => [l, i < k ? V[0] : "0"]));
const out = {
  n: 0,
  threw: 0,
  oneThrew: 0,
  diff: 0,
  fields: {},
  starOnly: 0,
  ex: [],
  near: { n: 0, d: 0 },
  level: { n: 0, d: 0 },
  random: { n: 0, d: 0 },
};
const strip = (o) => JSON.stringify(o).replaceAll("*", "");
for (let i = 0; i < N; i++) {
  const kind = ["near", "level", "random"][i % 3];
  const side = () => {
    if (kind == "random")
      return {
        motor: Object.fromEntries(M.map((l) => [l, pick(MS)])),
        lightTouch: Object.fromEntries(S.map((l) => [l, pick(SS)])),
        pinPrick: Object.fromEntries(S.map((l) => [l, pick(SS)])),
      };
    const k = kind == "near" ? 28 : 1 + ((rnd() * 27) | 0),
      cut = S[k];
    const mk = kind == "near" ? 10 : M.filter((m) => S.indexOf(m) < k).length;
    const o = { motor: fill(M, MS, mk), lightTouch: fill(S, SS, k), pinPrick: fill(S, SS, k) };
    for (let m = (rnd() * 5) | 0; m > 0; m--) {
      const t = pick(["motor", "lightTouch", "pinPrick"]);
      o[t][pick(t == "motor" ? M : S)] = pick(t == "motor" ? MS : SS);
    }
    return o;
  };
  const e = {
    right: side(),
    left: side(),
    voluntaryAnalContraction: pick(["Yes", "No", "NT"]),
    deepAnalPressure: pick(["Yes", "No", "NT"]),
  };
  let a, b, ta, tb;
  try {
    a = new A(structuredClone(e));
  } catch (x) {
    ta = 1;
  }
  try {
    b = new B(structuredClone(e));
  } catch (x) {
    tb = 1;
  }
  if (ta || tb) {
    out.threw++;
    if (ta !== tb) out.oneThrew++;
    continue;
  }
  out.n++;
  out[kind].n++;
  const pa = { ...a.classification, totals: a.totals },
    pb = { ...b.classification, totals: b.totals };
  if (JSON.stringify(pa) === JSON.stringify(pb)) continue;
  out.diff++;
  out[kind].d++;
  for (const k of Object.keys(pa)) {
    const x = pa[k],
      y = pb[k];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    if (typeof x == "object")
      for (const j of Object.keys(x)) {
        if (JSON.stringify(x[j]) !== JSON.stringify(y[j]))
          out.fields[k + "." + j] = (out.fields[k + "." + j] || 0) + 1;
      }
    else out.fields[k] = (out.fields[k] || 0) + 1;
  }
  if (strip(pa) === strip(pb)) out.starOnly++;
  else if (out.ex.length < 2) out.ex.push([pa.zoneOfPartialPreservations, pb.zoneOfPartialPreservations]);
}
console.log(JSON.stringify(out));
