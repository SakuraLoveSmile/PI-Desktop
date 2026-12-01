import { useEffect, useState } from "react";
import type { ProviderPublic } from "@pi-desktop/shared";
import { api } from "../../../../lib/api";

function usesLocalMagpie(provider: ProviderPublic | undefined): boolean {
  if (provider?.ownerPluginId !== "local.magpie-piplus" || !provider.enabled || !provider.baseUrl) return false;
  try {
    const url = new URL(provider.baseUrl);
    return ["http:", "https:"].includes(url.protocol)
      && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
      && url.pathname.replace(/\/$/, "") === "/agent/pidesktopplusformagpie/v1";
  } catch {
    return false;
  }
}

/** Read on selection and on return from Magpie; also observe edits with both windows visible. */
export function useMagpieEffort(provider: ProviderPublic | undefined): string | null {
  const enabled = usesLocalMagpie(provider);
  const [level, setLevel] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) {
      setLevel(null);
      return;
    }
    let generation = 0;
    const refresh = async () => {
      if (document.hidden) return;
      const current = ++generation;
      try {
        const value = await api.getMagpieEffort();
        if (current === generation) setLevel(value);
      } catch (error) {
        if (current !== generation) return;
        console.warn("Magpie effort unavailable", error);
        setLevel(null);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      generation++;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled]);
  return enabled ? level : null;
}
