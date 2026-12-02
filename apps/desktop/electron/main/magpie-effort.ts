import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";

import { MAGPIE_ACTIVE_EFFORTS } from "../shared/magpie-effort-levels.ts";

const efforts = new Set<string>(MAGPIE_ACTIVE_EFFORTS);

/** Both paths are local integration contracts. Only the agent's selected enum crosses IPC. */
export async function readMagpieEffort(home = homedir(), config = process.env.XDG_CONFIG_HOME): Promise<string | null> {
  const dotConfig = join(home, ".config");
  try {
    const manifest = JSON.parse(await readFile(join(dotConfig, "magpie-piplus/plugin/manifest.json"), "utf8"));
    if (manifest?.id !== "local.magpie-piplus" || !manifest.magpieModel ||
        !Array.isArray(manifest.contributes?.providers) || !manifest.contributes.providers.length) return null;
    const root = config && isAbsolute(config) ? config : dotConfig;
    const settings = JSON.parse(await readFile(join(root, "magpie/settings.json"), "utf8"));
    const level = settings?.agentEfforts?.pidesktopplusformagpie;
    if (level === "none") return "off";
    return efforts.has(level) ? level : null;
  } catch (error) {
    if (error instanceof SyntaxError || ["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes((error as NodeJS.ErrnoException).code ?? "")) return null;
    throw new Error("Could not read Magpie reasoning effort");
  }
}
