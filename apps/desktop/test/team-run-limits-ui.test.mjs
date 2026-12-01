import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";

test("Team run limit settings expose the enabled six/ten-hour defaults and Save action", async () => {
  const server = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TeamRunLimitsSettings } = await server.ssrLoadModule("/src/features/settings/TeamRunLimitsSettings.tsx");
    const i18n = createInstance();
    await i18n.init({ lng: "en", resources: { en: { translation: {
      common: { loading: "Loading" }, settings: { expertTeam: { save: "Save", runLimits: { title: "Limits", enabled: "Enable limits", soft: "Wrap-up hours", hard: "Pause hours" } } },
    } } } });
    const render = (component, props = {}) => renderToStaticMarkup(createElement(I18nextProvider, { i18n }, createElement(component, props)));
    const settings = render(TeamRunLimitsSettings);
    assert.match(settings, /role="switch"[^>]*aria-checked="true"/);
    assert.match(settings, /aria-label="Wrap-up hours"[^>]*value="6"/);
    assert.match(settings, /aria-label="Pause hours"[^>]*value="10"/);
    assert.match(settings, />Save<\/button>/);
  } finally { await server.close(); }
});
