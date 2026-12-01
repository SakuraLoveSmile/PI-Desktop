#!/usr/bin/env node
// Re-renders the target frames and the element inventory from canvas/reference.html with headless Chrome.
//
// Use it on the machine that captures the implementation, so fonts and anti-aliasing match on both sides.
// Re-rendering may change rasterization only. A frame whose height differs from inventory/inventory.json,
// or canvas data that differs from fixtures/canvas-data.json, is a layout problem: stop and report it.
//
// Usage: node tools/render-targets.mjs [--check] [--out <dir>] [--only <frame-prefix>] [--chrome <path>] [--force]
//   --check   verify data and frame heights only; write nothing
//   --out     directory for the PNGs and inventory.json (default: <package>/frames/rerender)
//   --only    render only frames whose "<family>.<state>" starts with this prefix, e.g. "rail" or "panel-360.run"
//   --chrome  Chrome or Chromium binary (default: $CHROME, else the usual macOS or Linux name)
//   --force   allow --out to point at frames/target (replaces the committed baselines)
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const check = args.includes("--check");
const only = option("--only");
const out = resolve(option("--out") ?? join(pkg, "frames", "rerender"));
const chrome =
  option("--chrome") ??
  process.env.CHROME ??
  (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "google-chrome");
if (!check && out === resolve(pkg, "frames", "target") && !args.includes("--force")) {
  throw new Error("Refusing to overwrite frames/target. Pass another --out, or --force to replace the baselines.");
}

// Same frame set as frames/target (SPEC §11).
const STATES = ["run", "review", "pause", "done", "edge"];
const FRAMES = [
  { name: "panel-360", q: "frame=panel&w=360", w: 360 },
  { name: "panel-360-hover", q: "frame=panel&w=360&hover=1", w: 360, states: ["run"] },
  { name: "panel-360-expanded", q: "frame=panel&w=360&expand=1", w: 360, states: ["edge"] },
  { name: "panel-414", q: "frame=panel&w=414", w: 414, states: ["run", "review", "pause", "done"] },
  { name: "rail", q: "frame=rail", w: 264 },
  { name: "chat", q: "frame=chat", w: 640, states: ["run", "review", "pause", "done"] },
  { name: "panel-360-scale125", q: "frame=panel&w=360&scale=1.25", w: 360, themes: ["dark"], states: ["run", "review", "pause", "done"] },
  { name: "member-tab", q: "frame=mtab", w: 360, states: ["run", "pause", "done"] },
];

const canvas = join(pkg, "canvas", "reference.html");
const html = readFileSync(canvas, "utf8");
const problems = [];

// The canvas data must equal the fixture, byte for byte after JSON round-tripping.
const start = html.indexOf("const DATA = ") + "const DATA = ".length;
const end = html.indexOf("\n};", start) + 2;
const data = new Function(`return (${html.slice(start, end)});`)();
const fixture = JSON.parse(readFileSync(join(pkg, "fixtures", "canvas-data.json"), "utf8"));
if (!isDeepStrictEqual(JSON.parse(JSON.stringify(data)), fixture)) problems.push("canvas DATA differs from fixtures/canvas-data.json");

const baseline = JSON.parse(readFileSync(join(pkg, "inventory", "inventory.json"), "utf8"));
const profile = mkdtempSync(join(tmpdir(), "pi-team-canvas-"));
const common = ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}`, "--virtual-time-budget=2000"];
const url = (query) => `${pathToFileURL(canvas).href}?${query}`;
const unescape = (text) => text.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const retry = (task) => {
  try {
    return task();
  } catch {
    return task(); // headless Chrome occasionally fails to start; one retry
  }
};

function inventoryOf(query, width) {
  const dom = execFileSync(chrome, [...common, `--window-size=${width},900`, "--dump-dom", url(`${query}&dump=1`)], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 64 << 20,
  });
  const match = dom.match(/<pre id="dump">([\s\S]*?)<\/pre>/);
  if (!match) throw new Error(`no inventory for ${query}`);
  return JSON.parse(unescape(match[1])).frames[0];
}

function screenshot(query, width, height, file) {
  execFileSync(chrome, [...common, "--force-device-scale-factor=2", `--window-size=${width},${height}`, `--screenshot=${file}`, url(query)], {
    stdio: "ignore",
  });
}

const inventory = {};
let shots = 0;
try {
  if (!check) mkdirSync(out, { recursive: true });
  for (const state of STATES) {
    for (const frame of FRAMES) {
      if (frame.states && !frame.states.includes(state)) continue;
      const key = `${frame.name}.${state}`;
      if (only && !key.startsWith(only)) continue;
      const rendered = retry(() => inventoryOf(`view=new&state=${state}&${frame.q}`, frame.w));
      inventory[key] = rendered;
      const expected = baseline[key]?.height;
      if (rendered.height !== expected) problems.push(`${key}: height ${rendered.height}, inventory.json says ${expected}`);
      if (rendered.scrollW > rendered.clientW || rendered.overflow.length) problems.push(`${key}: horizontal overflow`);
      if (check) continue;
      for (const theme of frame.themes ?? ["dark", "light"]) {
        retry(() => screenshot(`view=new&state=${state}&theme=${theme}&${frame.q}`, frame.w, rendered.height, join(out, `${key}.${theme}.png`)));
        shots++;
      }
    }
  }
  if (!check) writeFileSync(join(out, "inventory.json"), `${JSON.stringify(inventory, null, 1)}\n`);
} finally {
  rmSync(profile, { recursive: true, force: true });
}

console.log(JSON.stringify({ out: check ? null : out, frames: Object.keys(inventory).length, shots, problems }, null, 1));
if (problems.length) process.exitCode = 1;
