import { createElement } from "react";
import { slotSsr } from "./helpers/slot-ssr.mjs";
import { readComposerModule } from "./helpers/source-contracts.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadStyles } from "./helpers/styles.mjs";

const [modelMenuSource, pickerSource, sliderSource] = await Promise.all([
  readComposerModule("hooks/useComposerModelMenu.ts"),
  readComposerModule("ComposerModelPicker.tsx"),
  readComposerModule("ThinkingLevelSlider.tsx"),
]);
const listSource = await readComposerModule("ComposerModelList.tsx");
const composerSource = `${modelMenuSource}\n${pickerSource}\n${sliderSource}\n${listSource}`;
const stylesSource = await loadStyles();

test("Composer opens the model list directly without search or view tabs", () => {
  assert.match(pickerSource, /<ComposerModelList/);
  assert.match(pickerSource, /initialFocus="none"/);
  assert.doesNotMatch(composerSource, /modelSearchRef|setQuery|queryNeedle|filteredModelGroups|composer-model-search/);
  assert.match(pickerSource, /menuClassName="composer-model-menu composer-model-thinking-menu"/);
  assert.doesNotMatch(composerSource, /ComposerMenuView|showView|composer-menu-back|composer-menu-entry/);
  assert.doesNotMatch(composerSource, /className="composer-thinking"/);
  // Scheduled task drafts still supply their existing reset-to-default action.
  assert.match(pickerSource, /\{rootActions\}/);
});

test("model selection keeps the list and reasoning surface open", () => {
  assert.match(modelMenuSource, /await configureActiveSession\(\{[\s\S]*?thinkingLevel: nextThinkingLevel/);
  assert.match(modelMenuSource, /const flatModels = useMemo\([\s\S]*?modelGroups\.flatMap/);
  assert.match(modelMenuSource, /const thinkingMenuLevels = sessionThinkingMenuLevels\(availableThinkingLevels\)/);
});

test("switching models adopts the target default without resetting same-model overrides", () => {
  assert.match(modelMenuSource, /const selectedSameModel =\s*activeSessionId &&\s*candidate\.id === provider\?\.id &&\s*sameComposerModelId\(modelId \?\? "", nextModelId\);/);
  assert.match(
    modelMenuSource,
    /const nextThinkingLevel = selectedSameModel\s*\?\s*thinkingLevelForProvider\(nextModelProvider, thinkingLevel\)[\s\S]*?initialThinkingLevelForBinding\(\s*nextBinding,\s*nextModelProvider\?\.supportedThinkingLevels,\s*\)[\s\S]*?initialThinkingLevelForUnmatchedModel\(\s*nextBinding,\s*nextModelProvider\?\.supportedThinkingLevels,\s*\)/,
  );
});
test("the reasoning range announces the actual supported model stops and selection", async (t) => {
  const ssr = await slotSsr(t);
  const { ThinkingLevelSlider } = await ssr.load("/src/features/chat/composer/ThinkingLevelSlider.tsx");
  const levels = ["off", "medium", "high"];
  const html = ssr.render(createElement(ThinkingLevelSlider, { levels, level: "medium", label: "Reasoning", commit: async () => true }));
  const range = html.match(/<input[^>]*>/)?.[0];
  assert.ok(range);
  for (const attr of ['type="range"', 'aria-label="Reasoning"', 'aria-valuetext="medium"', 'min="0"', 'max="2"', 'step="1"', 'value="1"']) {
    assert.ok(range.includes(attr), attr);
  }
  assert.deepEqual([...html.matchAll(/data-level="([^"]+)"/g)].map(match => match[1]), levels);
  assert.doesNotMatch(html, /<button/);
});

test("high effort fills the rail with stars and off shows its localized label", async (t) => {
  const ssr = await slotSsr(t);
  const { ThinkingLevelSlider } = await ssr.load("/src/features/chat/composer/ThinkingLevelSlider.tsx");
  const render = level => ssr.render(createElement(ThinkingLevelSlider, {
    levels: ["off", "low", "high"], level, label: "Reasoning", offLabel: "Disabled", commit: async () => true,
  }));
  assert.match(render("off"), /<b>Disabled<\/b>/);
  assert.doesNotMatch(render("off"), /composer-effort-star/);
  assert.match(render("high"), /<b>high<\/b>/);
  assert.equal(render("high").match(/class="composer-effort-star"/g)?.length, 22);
});

test("opening the combined menu loads model metadata", () => {
  assert.match(
    composerSource,
    /useEffect\(\(\) => \{\n    if \(!open\) return;\n    for \(const candidate of providers\)\s*\{/,
  );
  assert.match(composerSource, /void loadProviderModels\(candidate\.id\);/);
  assert.match(composerSource, /\}, \[loadProviderModels, open, providers\]\);/);
});

test("the combined chip and menu meet the compact accessible visual contract", () => {
  assert.match(composerSource, /aria-haspopup="menu"/);
  assert.match(composerSource, /aria-expanded=\{open\}/);
  assert.match(composerSource, /role="menuitemradio"/);
  assert.match(composerSource, /aria-checked=\{active\}/);
  assert.doesNotMatch(composerSource, /aria-checked=\{thinkingLevel === level\}/);
  assert.match(composerSource, /if \(!focusedRow\) return/);
  assert.match(composerSource, /event\.nativeEvent\.isComposing/);
  assert.match(composerSource, /event\.key === "Escape"/);
  assert.match(stylesSource, /\.composer-model-thinking-menu\s*\{[\s\S]*?position:\s*fixed;/);
  assert.match(stylesSource, /\.composer-model-thinking-menu\s*\{[\s\S]*?top:\s*0;/);
  assert.match(stylesSource, /\.composer-model-thinking-menu\s*\{[\s\S]*?width:\s*min\(\d+px,\s*calc\(100vw - 24px\)\)/);
  assert.match(composerSource, /className="composer-model-thinking-icon"[\s\S]*?<IconBot size=\{14\} \/>/);
  assert.doesNotMatch(stylesSource, /\.composer-model-thinking-icon\.is-off/);
  assert.match(stylesSource, /@media \(prefers-reduced-motion: reduce\)/);
});

test("model groups use the account-aware display name", () => {
  assert.match(composerSource, /providerDisplayName: providerDisplayName\(candidate\)/);

  assert.match(composerSource, /aria-label=\{group\.providerDisplayName\}/);
  assert.match(composerSource, /\{group\.providerDisplayName\}/);
});

test("Composer preserves aliases but never shows a catalog friendly name for an unaliased model", async () => {
  const chipSource = await readFile(new URL("../src/components/Composer.tsx", import.meta.url), "utf8");
  assert.match(chipSource, /composerModelDisplayName\(provider, modelId\)/);
  assert.doesNotMatch(chipSource, /composerModelDisplayName\(provider, modelId, selectedModelInfo\?\.displayName\)/);
  assert.match(listSource, /const optionTitle = model\.modelId/);
  assert.match(listSource, /sameComposerModelId\(selectedModelId \?\? "", model\.modelId\)/);
  assert.match(modelMenuSource, /modelId: nextModelId/);
  assert.match(modelMenuSource, /sameComposerModelId\(entry\.id, nextModelId\)/);
  assert.match(modelMenuSource, /sameComposerModelId\(entry\.model\.modelId, modelId \?\? ""\)/);
});

test("reasoning projection uses the selected exact catalog row and binding", async () => {
  const source = await readComposerModule("model.ts");
  assert.match(source, /sameComposerModelId\(candidate\.modelId, modelId\)/);
  assert.match(source, /sameComposerModelId\(candidate\.id, modelId\)/);
});

test("model management is caller opt-in and chat opens the real settings route", async () => {
  assert.match(pickerSource, /t\("settings\.modelConfigurations"\)/);
  assert.match(pickerSource, /\{onOpenModelSettings \? \(/);
  assert.match(pickerSource, /onOpenModelSettings\(\)/);
  assert.doesNotMatch(modelMenuSource, /setSettingsTab/);
  const toolbar = await readComposerModule("ComposerToolbar.tsx");
  assert.match(toolbar, /onOpenModelSettings=\{\(\) => setSettingsTab\("agent"\)\}/);
});

test("an alias is told apart from the catalog name, and capabilities are icons", () => {
  // A row shows one of the two names, never both: the alias the user set wins
  // over the catalog's, and it carries its own chip so which one is on screen
  // stays visible.
  assert.match(listSource, /\?\.alias\?\.trim\(\)/);
  assert.match(listSource, /\{alias \|\| optionDisplayName\}/);
  assert.match(listSource, /composer-model-label \$\{alias \? "is-alias" : ""\}/);
  assert.match(
    stylesSource,
    /\.composer-model-label\.is-alias\s*\{[^}]*background:\s*var\(--ds-tile-deep\);/,
  );
  // Capability markers are icons whose accessible name stays the translated
  // label, because the spelled-out badges were the widest thing in a row.
  assert.match(listSource, /IconSparkles size=\{12\}/);
  assert.match(listSource, /IconEye size=\{12\}/);
  assert.match(listSource, /chat\.modelBadgeReasoning/);
  assert.match(listSource, /chat\.modelBadgeVision/);
});

test("model menu uses a solid surface and separated options", () => {
  const block = stylesSource.match(/\.composer-model-thinking-menu \{([^}]+)\}/)?.[1];
  assert.match(block, /background:\s*var\(--ds-bg-elevated-opaque\);/);
  assert.doesNotMatch(block, /transparent/);
  assert.match(block, /backdrop-filter:\s*none;/);
});
