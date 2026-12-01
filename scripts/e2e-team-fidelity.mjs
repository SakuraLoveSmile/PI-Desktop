#!/usr/bin/env node
/**
 * Captures the Expert Team fidelity frames of SPEC §11 (PI-UI-1134).
 *
 * Pipeline, as in scripts/e2e-team-run-limits-ui.mjs and
 * scripts/e2e-overview-reference.mjs: esbuild bundles
 * scripts/e2e/team-fidelity.tsx, one Tailwind compilation produces the app
 * stylesheet, one Electron BrowserWindow renders one frame and capturePage()
 * writes the PNG. Nothing here touches the shipped app or a user profile.
 *
 * Usage: node scripts/e2e-team-fidelity.mjs [--only <family.state>] [--out <dir>] [--keep]
 *   --only  capture frames whose "<family>.<state>" starts with this prefix
 *   --out   PNG directory (default .review-evidence/team-fidelity, created)
 *   --keep  keep the temporary bundle/profile directory and print its path
 *
 * The frame list lives in the entry (FRAMES): the script asks the page for it,
 * so the SPEC §11 matrix has exactly one copy and the file names come out as
 * "<family>.<state>.<theme>.png" by construction.
 *
 * Widths are the SPEC §11 container widths, DPR is 2, reduced motion is forced,
 * the wall clock is frozen, and every frame is captured at its full content
 * height (the window is resized to the measured frame height, not to a viewport).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assert } from "./e2e/assert.mjs";
import { resolveElectronBinary } from "./e2e/boot.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const designDir = join(root, "docs/design/expert-team/2026-12-01");
/** SPEC §11 frame count; the target-directory check below also proves the names. */
const EXPECTED_FRAMES = 50;
/** SPEC §11 rasterization: DPR 2 for every frame. */
const DEVICE_SCALE_FACTOR = 2;
/** One frozen instant, so relative clocks do not drift between captures. */
const FROZEN_CLOCK = "2026-12-01T04:00:00.000Z";
const TIMEOUT_MS = 180_000;

const usage =
  "Usage: node scripts/e2e-team-fidelity.mjs [--only <family.state>] [--out <dir>] [--keep]";
const args = process.argv.slice(2);
let only;
let outArgument;
let keep = false;
for (let index = 0; index < args.length; index += 1) {
  const argument = args[index];
  if (argument === "--keep") {
    keep = true;
    continue;
  }
  if (argument === "--help" || argument === "-h") {
    console.log(usage);
    process.exit(0);
  }
  if (argument === "--only" || argument === "--out") {
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`${argument} needs a value`);
    if (argument === "--only") only = value;
    else outArgument = value;
    index += 1;
    continue;
  }
  throw new Error(`Unknown argument: ${argument}\n${usage}`);
}

const outDir = outArgument ? resolve(outArgument) : join(root, ".review-evidence", "team-fidelity");
const require = createRequire(join(root, "packages/agent-runtime/package.json"));
const { build } = require("esbuild");
const desktopRequire = createRequire(join(root, "apps/desktop/package.json"));
const { compile } = desktopRequire("tailwindcss");
const { Scanner } = desktopRequire("@tailwindcss/oxide");
const { electronBinary } = resolveElectronBinary(root);

const temp = await mkdtemp(join(tmpdir(), "pi-team-fidelity-"));
const profile = join(temp, "profile");
let child;

/**
 * The BrowserWindow driver. It runs inside Electron, so it is a string: one
 * frame per loop iteration, one capturePage() per frame, one report at the end.
 */
function mainScript() {
  return `const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { statSync, writeFileSync } = require("node:fs");

const outDir = process.env.PI_FIDELITY_OUT;
const only = process.env.PI_FIDELITY_ONLY || "";
const deviceScaleFactor = Number(process.env.PI_FIDELITY_DPR || "2");
const SEL_READY = '[data-ready="true"]';
const SEL_HOVER = '[data-testid="team-member-row"]';
const SEL_EXPAND = '[data-testid="team-attention-more"]';

app.setPath("userData", process.env.PI_FIDELITY_PROFILE);
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("force-device-scale-factor", String(deviceScaleFactor));
app.commandLine.appendSwitch("force-prefers-reduced-motion");
app.commandLine.appendSwitch("hide-scrollbars");

const progress = (payload) => console.log("TEAM_FIDELITY_PROGRESS " + JSON.stringify(payload));
const report = (payload) => console.log("TEAM_FIDELITY_REPORT " + JSON.stringify(payload));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    show: false,
    width: 360,
    height: 800,
    useContentSize: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  window.webContents.on("console-message", (event) => console.error("renderer: " + event.message));
  const js = (code) => window.webContents.executeJavaScript(code);
  const settle = () => js("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  const records = [];

  const waitForReady = async () => {
    for (let attempt = 0; attempt < 400; attempt += 1) {
      if (await js("Boolean(document.querySelector(" + JSON.stringify(SEL_READY) + "))")) return;
      await sleep(50);
    }
    throw new Error("the frame never set data-ready");
  };

  const pointOf = (selector) =>
    js("(() => { const element = document.querySelector(" + JSON.stringify(selector) + "); if (!element) return null; const rect = element.getBoundingClientRect(); return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) }; })()");
  const attributeOf = (selector, attribute) =>
    js("(() => { const element = document.querySelector(" + JSON.stringify(selector) + "); return element ? element.getAttribute(" + JSON.stringify(attribute) + ") : null; })()");
  const isHovered = (selector) =>
    js("(() => { const element = document.querySelector(" + JSON.stringify(selector) + "); return element ? element.matches(" + JSON.stringify(":hover") + ") : null; })()");

  // Full content height, not a fixed viewport: resize until the frame stops growing.
  const sizeToContent = async (width) => {
    let height = Math.max(1, await js("globalThis.__PI_FIDELITY__.measure()"));
    for (let attempt = 0; attempt < 6; attempt += 1) {
      window.setContentSize(width, height);
      await settle();
      const next = Math.max(1, await js("globalThis.__PI_FIDELITY__.measure()"));
      if (next === height) return { width, height };
      height = next;
    }
    return { width, height };
  };

  try {
    await window.loadFile(path.join(__dirname, "index.html"));
    const probe = await js("globalThis.__PI_FIDELITY__ ? globalThis.__PI_FIDELITY__.probe() : null");
    if (!probe) throw new Error("the entry did not expose globalThis.__PI_FIDELITY__");
    if (probe.devicePixelRatio !== deviceScaleFactor) throw new Error("devicePixelRatio is " + probe.devicePixelRatio + ", expected " + deviceScaleFactor);
    if (!probe.reducedMotion) throw new Error("prefers-reduced-motion is not forced");
    const frames = await js("globalThis.__PI_FIDELITY__.frames");
    const selected = frames.filter((config) => (config.family + "." + config.state).startsWith(only));
    if (!selected.length) throw new Error("no frame matches --only " + only);
    for (const config of selected) {
      const name = config.family + "." + config.state + "." + config.theme;
      const notes = [];
      await js("globalThis.__PI_FIDELITY_CONFIG__ = " + JSON.stringify(config) + "; true");
      await js("globalThis.__PI_FIDELITY__.render()");
      await waitForReady();
      if (config.expand) {
        const point = await pointOf(SEL_EXPAND);
        if (!point) notes.push("expand: " + SEL_EXPAND + " is missing");
        else {
          window.webContents.sendInputEvent({ type: "mouseDown", button: "left", clickCount: 1, x: point.x, y: point.y });
          window.webContents.sendInputEvent({ type: "mouseUp", button: "left", clickCount: 1, x: point.x, y: point.y });
          await settle();
          if ((await attributeOf(SEL_EXPAND, "aria-expanded")) !== "true") notes.push("expand: the strip did not report aria-expanded=true");
        }
      }
      const size = await sizeToContent(config.width);
      if (config.hover) {
        const point = await pointOf(SEL_HOVER);
        if (!point) notes.push("hover: " + SEL_HOVER + " is missing");
        else {
          window.webContents.sendInputEvent({ type: "mouseMove", x: point.x, y: point.y });
          await settle();
          if ((await isHovered(SEL_HOVER)) !== true) notes.push("hover: the member row did not report :hover");
        }
      } else {
        // Keep the pointer off the frame so a previous hover cannot leak in.
        window.webContents.sendInputEvent({ type: "mouseMove", x: 1, y: 1 });
        await settle();
      }
      const image = await window.capturePage();
      const file = path.join(outDir, name + ".png");
      writeFileSync(file, image.toPNG());
      const pixels = image.getSize();
      const expectedWidth = config.width * deviceScaleFactor;
      if (pixels.width !== expectedWidth) throw new Error(name + ": captured " + pixels.width + "px wide, expected " + expectedWidth + " at DPR " + deviceScaleFactor);
      const boxes = await js("globalThis.__PI_FIDELITY__.boxes()");
      const record = {
        frame: name,
        boxes,
        family: config.family,
        surface: config.surface,
        state: config.state,
        theme: config.theme,
        cssWidth: config.width,
        cssHeight: size.height,
        pixelWidth: pixels.width,
        pixelHeight: pixels.height,
        fontScale: config.fontScale,
        hover: config.hover,
        expand: config.expand,
        bytes: statSync(file).size,
        notes,
      };
      records.push(record);
      progress({ frame: name, css: config.width + "x" + size.height, pixels: pixels.width + "x" + pixels.height, bytes: record.bytes, notes });
    }
    report({ ok: true, out: outDir, deviceScaleFactor, probe, frames: records });
    app.quit();
  } catch (error) {
    report({ ok: false, error: String(error), stack: error && error.stack, out: outDir, frames: records });
    app.exit(1);
  }
});
`;
}

/** Runs before the bundle: no module in the frame may see a live wall clock. */
function clockScript() {
  return [
    "/** Frozen wall clock: relative timestamps must not drift between captures. */",
    "(() => {",
    "  const RealDate = Date;",
    `  const fixed = new RealDate(${JSON.stringify(FROZEN_CLOCK)}).getTime();`,
    "  globalThis.Date = new Proxy(RealDate, {",
    "    construct(target, parameters) {",
    "      return parameters.length === 0 ? new RealDate(fixed) : new RealDate(...parameters);",
    "    },",
    "    apply() {",
    "      return new RealDate(fixed).toString();",
    "    },",
    "  });",
    "  globalThis.__PI_FIDELITY_CLOCK__ = new RealDate(fixed).toISOString();",
    "})();",
    "",
  ].join("\n");
}

const CONTENT_SECURITY_POLICY =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:";

function indexDocument() {
  return [
    "<!doctype html>",
    '<meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}">`,
    '<link rel="stylesheet" href="renderer.css">',
    "<title>Expert Team fidelity frame</title>",
    "<body>",
    '<script src="clock.js"></script>',
    '<script src="renderer.js"></script>',
    "",
  ].join("\n");
}

/** Relative to the repository when the directory is inside it, absolute otherwise. */
function displayPath(path) {
  const inside = relative(root, path);
  return !inside || inside.startsWith("..") ? path : inside;
}

/** Streams one progress line per captured frame while collecting the full log. */
function forward(chunk, state) {
  state.output += chunk;
  state.pending += chunk;
  const lines = state.pending.split("\n");
  state.pending = lines.pop() ?? "";
  for (const line of lines) {
    if (!line.startsWith("TEAM_FIDELITY_PROGRESS ")) continue;
    const payload = JSON.parse(line.slice("TEAM_FIDELITY_PROGRESS ".length));
    const notes = payload.notes.length ? `  notes: ${payload.notes.join("; ")}` : "";
    console.log(`  ${payload.frame}  ${payload.css}  ->  ${payload.pixels}  ${payload.bytes}B${notes}`);
  }
}

async function capture() {
  await build({
    entryPoints: [join(root, "scripts/e2e/team-fidelity.tsx")],
    outfile: join(temp, "renderer.js"),
    bundle: true,
    platform: "browser",
    format: "iife",
    jsx: "automatic",
    conditions: ["style", "browser", "import", "default"],
    loader: { ".woff": "file", ".woff2": "file", ".ttf": "file", ".svg": "dataurl" },
    define: { "process.env.NODE_ENV": "\"development\"" },
    alias: {
      "@pi-desktop/i18n": join(root, "packages/i18n/src/index.ts"),
      "@pi-desktop/shared": join(root, "packages/shared/src/index.ts"),
      react: join(root, "apps/desktop/node_modules/react"),
      "react-dom": join(root, "apps/desktop/node_modules/react-dom"),
    },
    nodePaths: [join(root, "apps/desktop/node_modules")],
  });
  const stylesheet = join(temp, "renderer.css");
  const bundled = await readFile(stylesheet, "utf8");
  assert(
    bundled.includes("@tailwind"),
    "esbuild did not inline the Tailwind directives of apps/desktop/src/styles/globals.css",
  );
  // compile(css).build([]) emits no Tailwind utilities, which would drop every
  // utility class the app components use. Scan candidates the way the production
  // build does, so the frames use the real stylesheet and not a token-only subset.
  const candidates = new Scanner({
    sources: [
      { base: join(root, "apps/desktop/src"), pattern: "**/*", negated: false },
      { base: join(root, "scripts/e2e"), pattern: "**/*.tsx", negated: false },
    ],
  }).scan();
  const compiler = await compile(bundled);
  const css = compiler.build(candidates);
  assert(/\.flex\s*\{/.test(css), "the compiled stylesheet has no Tailwind utilities");
  await writeFile(stylesheet, css);
  await writeFile(join(temp, "clock.js"), clockScript());
  await writeFile(join(temp, "index.html"), indexDocument());
  await writeFile(join(temp, "main.cjs"), mainScript());
  await mkdir(outDir, { recursive: true });
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  env.PI_FIDELITY_OUT = outDir;
  env.PI_FIDELITY_ONLY = only ?? "";
  env.PI_FIDELITY_PROFILE = profile;
  env.PI_FIDELITY_DPR = String(DEVICE_SCALE_FACTOR);
  child = spawn(electronBinary, [join(temp, "main.cjs")], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const state = { output: "", pending: "" };
  for (const stream of [child.stdout, child.stderr]) {
    stream.on("data", (data) => forward(String(data), state));
  }
  const timeout = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
  let code;
  try {
    code = await new Promise((done, failed) => {
      child.once("error", failed);
      child.once("close", done);
    });
  } finally {
    clearTimeout(timeout);
  }
  const line = state.output
    .split(/\r?\n/)
    .find((value) => value.startsWith("TEAM_FIDELITY_REPORT "));
  assert(line, `the capture run returned no report (exit=${code}): ${state.output.slice(-4000)}`);
  const result = JSON.parse(line.slice("TEAM_FIDELITY_REPORT ".length));
  if (!result.ok) {
    throw new Error(`the capture run failed: ${result.error}\n${state.output.slice(-4000)}`);
  }
  assert(code === 0, `electron exited with ${code}: ${state.output.slice(-4000)}`);
  return result;
}

/** The captured names must be exactly the committed target names of SPEC §11. */
async function checkTargetNames(frames) {
  const targetDir = join(designDir, "frames", "target");
  if (!existsSync(targetDir)) return { targetDirectory: null, missing: [], extra: [] };
  const targets = (await readdir(targetDir))
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.slice(0, -".png".length));
  const captured = new Set(frames.map((frame) => frame.frame));
  const missing = only ? [] : targets.filter((name) => !captured.has(name));
  const extra = frames.map((frame) => frame.frame).filter((name) => !targets.includes(name));
  if (!only) {
    assert(
      missing.length === 0,
      `frames missing from the capture (${missing.length}): ${missing.slice(0, 8).join(", ")}`,
    );
  }
  assert(extra.length === 0, `captured frames without a target PNG: ${extra.slice(0, 8).join(", ")}`);
  return { targetDirectory: relative(root, targetDir), missing, extra };
}

/** Target heights come from the canvas inventory; the stub does not reach them yet. */
async function targetHeights() {
  const file = join(designDir, "inventory", "inventory.json");
  if (!existsSync(file)) return {};
  const inventory = JSON.parse(await readFile(file, "utf8"));
  return Object.fromEntries(
    Object.entries(inventory).map(([key, value]) => [key, value.height]),
  );
}

let exitCode = 0;
try {
  const started = Date.now();
  const result = await capture();
  const frames = result.frames;
  assert(frames.length > 0, "the capture wrote no frame");
  if (!only) {
    assert(
      frames.length === EXPECTED_FRAMES,
      `captured ${frames.length} frames, SPEC §11 has ${EXPECTED_FRAMES}`,
    );
  }
  const targets = await checkTargetNames(frames);
  const heights = await targetHeights();
  const bytes = frames.reduce((total, frame) => total + frame.bytes, 0);
  const summary = {
    ok: true,
    stage: "stub",
    out: result.out,
    only: only ?? null,
    deviceScaleFactor: result.deviceScaleFactor,
    frozenClock: FROZEN_CLOCK,
    durationMs: Date.now() - started,
    probe: result.probe,
    targets,
    frames: frames.map((frame) => ({
      ...frame,
      file: join(result.out, `${frame.frame}.png`),
      targetHeight: heights[`${frame.family}.${frame.state}`] ?? null,
    })),
    totals: {
      frames: frames.length,
      bytes,
      notes: frames.reduce((total, frame) => total + frame.notes.length, 0),
      widths: [...new Set(frames.map((frame) => frame.pixelWidth))].sort((left, right) => left - right),
      heights: {
        min: Math.min(...frames.map((frame) => frame.pixelHeight)),
        max: Math.max(...frames.map((frame) => frame.pixelHeight)),
      },
    },
  };
  await writeFile(join(result.out, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(
    `TEAM_FIDELITY_CAPTURED ${frames.length} frames -> ${displayPath(result.out)} ` +
      `(DPR ${result.deviceScaleFactor}, ${bytes}B, heights ${summary.totals.heights.min}-${summary.totals.heights.max}px)`,
  );
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  exitCode = 1;
  console.error(`TEAM_FIDELITY_FAILED ${error?.stack ?? String(error)}`);
} finally {
  if (child && child.exitCode === null) child.kill("SIGKILL");
  if (keep) console.log(`TEAM_FIDELITY_TEMP ${temp}`);
  else await rm(temp, { recursive: true, force: true });
}
process.exitCode = exitCode;
