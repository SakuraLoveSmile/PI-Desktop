import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { readMagpieEffort } from "../electron/main/magpie-effort.ts";

test("only the connected Plus agent's configured effort reaches the picker", async (t) => {
  const home = await mkdtemp(join(tmpdir(), "pi-magpie-effort-"));
  t.after(() => rm(home, { recursive: true, force: true }));
  const config = join(home, "xdg");
  const manifest = join(home, ".config/magpie-piplus/plugin/manifest.json");
  const settings = join(config, "magpie/settings.json");
  const write = async (file, json) => {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(json));
  };
  const read = () => readMagpieEffort(home, config);
  await write(settings, { agentEfforts: { pidesktopplusformagpie: "max" } });
  assert.equal(await read(), null);
  const connected = { id: "local.magpie-piplus", magpieModel: "example/model",
    contributes: { providers: [{ id: "magpie" }] } };
  await write(manifest, connected);
  assert.equal(await read(), "max");
  for (const [level, expected] of [["none", "off"], ["ultra", "ultra"], ["bogus", null], [null, null]]) {
    await write(settings, { agentEfforts: { pidesktopplusformagpie: level, pi: "high" } });
    assert.equal(await read(), expected);
  }
  await write(settings, { agentEfforts: { pi: "high" } });
  assert.equal(await read(), null);
  await writeFile(settings, "{");
  assert.equal(await read(), null);
  await write(settings, { agentEfforts: { pidesktopplusformagpie: "high" } });
  await write(manifest, { ...connected, contributes: { providers: [] } });
  assert.equal(await read(), null);
});
