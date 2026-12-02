import { describe, expect, it } from "vitest";
import { deEntries } from "./changelog-de.js";
import { enEntries } from "./changelog-en.js";
import { esEntries } from "./changelog-es.js";
import { frEntries } from "./changelog-fr.js";
import { koEntries } from "./changelog-ko.js";
import { loadChangelogCatalog } from "./changelog-loader.js";
import { ptBREntries } from "./changelog-pt-BR.js";
import { trEntries } from "./changelog-tr.js";
import { zhCNEntries } from "./changelog-zh-CN.js";
import { zhTWEntries } from "./changelog-zh-TW.js";
import { CHANGELOG, type ChangelogEntry, type ChangelogLocale } from "./changelog.js";
import { PLUS_UPSTREAM_CUTOFF, withPlusEntries } from "./plus-changelog.js";

const upstreamCatalogs: Record<ChangelogLocale, readonly ChangelogEntry[]> = {
  en: enEntries,
  "zh-CN": zhCNEntries,
  "zh-TW": zhTWEntries,
  tr: trEntries,
  de: deEntries,
  es: esEntries,
  fr: frEntries,
  ko: koEntries,
  "pt-BR": ptBREntries,
};
const locales = Object.keys(upstreamCatalogs) as ChangelogLocale[];

describe("Plus changelog overlay", () => {
  it.each(locales)("preserves the cutoff history after Plus entries for %s", (locale) => {
    const upstream = upstreamCatalogs[locale];
    const cutoffIndex = upstream.findIndex((entry) => entry.version === PLUS_UPSTREAM_CUTOFF);

    // A sync that removes the cutoff must fail here rather than silently
    // accepting the runtime's Plus-only fallback as a complete catalog.
    expect(cutoffIndex).toBeGreaterThanOrEqual(0);
    const catalog = withPlusEntries(locale, upstream);
    expect(catalog[0]?.version).toBe("0.15.31");
    expect(catalog[0]?.date).toBe("2026-12-02");
    expect(catalog[1]?.version).toBe("0.15.30");
    expect(catalog[1]?.date).toBe("2026-12-01");
    expect(catalog[2]?.version).toBe("0.15.29");
    expect(catalog[2]?.date).toBe("2026-11-30");
    expect(catalog[3]?.version).toBe("0.15.28");
    expect(catalog[3]?.date).toBe("2026-11-27");
    expect(catalog[4]?.version).toBe("0.15.27");
    expect(catalog[4]?.date).toBe("2026-11-27");
    expect(catalog[5]?.version).toBe("0.15.26");
    expect(catalog[5]?.date).toBe("2026-11-26");
    expect(catalog[6]?.version).toBe("0.15.25");
    expect(catalog[6]?.date).toBe("2026-11-26");
    expect(catalog[7]?.version).toBe("0.15.24");
    expect(catalog[7]?.date).toBe("2026-11-25");
    expect(catalog[8]?.version).toBe("0.15.23");
    expect(catalog[8]?.date).toBe("2026-11-23");
    expect(catalog[9]?.version).toBe("0.15.22");
    expect(catalog[9]?.date).toBe("2026-11-23");
    expect(catalog[10]?.version).toBe("0.15.21");
    expect(catalog[10]?.date).toBe("2026-11-18");
    expect(catalog[11]?.version).toBe("0.15.20");
    expect(catalog[11]?.date).toBe("2026-11-16");
    expect(catalog[12]?.version).toBe("0.15.19");
    expect(catalog[12]?.date).toBe("2026-11-15");
    expect(catalog[13]?.version).toBe("0.15.18");
    expect(catalog[13]?.date).toBe("2026-11-14");
    expect(catalog[14]?.version).toBe("0.15.17");
    expect(catalog[14]?.date).toBe("2026-11-12");
    expect(catalog[15]?.version).toBe("0.15.16");
    expect(catalog[15]?.date).toBe("2026-11-10");
    expect(catalog[16]?.version).toBe("0.15.15");
    expect(catalog[16]?.date).toBe("2026-11-10");
    expect(catalog[17]?.version).toBe("0.15.14");
    expect(catalog[17]?.date).toBe("2026-11-09");
    expect(catalog[18]?.version).toBe("0.15.13");
    expect(catalog[18]?.date).toBe("2026-11-08");
    expect(catalog[19]?.version).toBe("0.15.12");
    expect(catalog[19]?.date).toBe("2026-11-02");
    expect(catalog[20]?.version).toBe("0.15.11");
    expect(catalog[20]?.date).toBe("2026-11-01");
    expect(catalog[21]?.version).toBe("0.15.10");
    expect(catalog[21]?.date).toBe("2026-10-25");
    expect(catalog[22]?.version).toBe("0.15.9");
    expect(catalog[22]?.date).toBe("2026-10-24");
    expect(catalog[23]?.version).toBe("0.15.8");
    expect(catalog[23]?.date).toBe("2026-10-24");
    expect(catalog[24]?.version).toBe("0.15.7");
    expect(catalog[24]?.date).toBe("2026-10-02");
    expect(catalog[25]?.version).toBe("0.15.6");
    expect(catalog[25]?.date).toBe("2026-09-23");
    expect(catalog[26]?.version).toBe("0.15.5");
    expect(catalog[26]?.date).toBe("2026-09-23");
    expect(catalog[27]?.version).toBe("0.15.2");
    expect(catalog[27]?.date).toBe("2026-09-21");
    expect(catalog[28]?.version).toBe("0.15.1");
    expect(catalog[28]?.date).toBe("2026-09-19");
    expect(catalog[29]?.version).toBe("0.15.0");
    expect(catalog[29]?.date).toBe("2026-09-17");
    expect(catalog[30]?.version).toBe("0.14.9");
    expect(catalog[30]?.date).toBe("2026-09-17");
    expect(catalog[31]?.version).toBe("0.14.8");
    expect(catalog[31]?.date).toBe("2026-09-14");
    expect(catalog[32]?.version).toBe("0.14.6");
    expect(catalog[32]?.date).toBe("2026-09-10");
    expect(catalog[33]?.version).toBe("0.14.5");
    expect(catalog[33]?.date).toBe("2026-09-09");
    expect(catalog[34]?.version).toBe("0.14.4");
    expect(catalog[34]?.date).toBe("2026-09-09");
    expect(catalog[35]?.version).toBe("0.14.3");
    expect(catalog[35]?.date).toBe("2026-09-09");
    expect(catalog[36]?.version).toBe("0.14.2");
    expect(catalog[36]?.date).toBe("2026-09-08");
    expect(catalog[37]?.version).toBe("0.14.1");
    expect(catalog[37]?.date).toBe("2026-09-08");
    expect(catalog[38]?.version).toBe("0.14.0");
    expect(catalog[38]?.date).toBe("2026-09-08");
    expect(catalog[39]?.version).toBe("0.13.11");
    expect(catalog[39]?.date).toBe("2026-09-07");
    expect(catalog[40]?.version).toBe("0.13.10");
    expect(catalog[40]?.date).toBe("2026-09-07");
    expect(catalog[41]?.version).toBe("0.13.9");
    expect(catalog[41]?.date).toBe("2026-09-06");
    expect(catalog[42]?.version).toBe("0.13.8");
    expect(catalog[42]?.date).toBe("2026-09-06");
    expect(catalog[43]?.version).toBe("0.13.7");
    expect(catalog[43]?.date).toBe("2026-09-06");
    expect(catalog[44]?.version).toBe("0.13.6");
    expect(catalog[44]?.date).toBe("2026-09-06");
    expect(catalog[45]?.version).toBe("0.13.5");
    expect(catalog[45]?.date).toBe("2026-09-06");
    expect(catalog[46]?.version).toBe("0.13.4");
    expect(catalog[46]?.date).toBe("2026-09-05");
    expect(catalog[47]?.version).toBe("0.13.3");
    expect(catalog[47]?.date).toBe("2026-09-05");
    expect(catalog[48]?.version).toBe("0.13.2");
    expect(catalog[48]?.date).toBe("2026-09-05");
    expect(catalog[49]?.version).toBe("0.13.1");
    expect(catalog[49]?.date).toBe("2026-09-05");
    expect(catalog[50]?.version).toBe("0.13.0");
    expect(catalog[50]?.date).toBe("2026-09-04");
    expect(catalog[51]?.version).toBe("0.12.4");
    expect(catalog[51]?.date).toBe("2026-09-04");
    expect(catalog[52]?.version).toBe("0.12.3");
    expect(catalog[52]?.date).toBe("2026-09-03");
    expect(catalog[53]?.version).toBe("0.12.2");
    expect(catalog[53]?.date).toBe("2026-09-03");
    expect(catalog[54]?.version).toBe("0.12.1");
    expect(catalog[54]?.date).toBe("2026-09-03");
    expect(catalog[55]?.version).toBe("0.12.0");
    expect(catalog[55]?.date).toBe("2026-09-02");
    expect(catalog[56]?.version).toBe("0.11.4");
    expect(catalog[56]?.date).toBe("2026-09-01");
    expect(catalog[57]?.version).toBe("0.11.3");
    expect(catalog[57]?.date).toBe("2026-08-31");
    expect(catalog[58]?.version).toBe("0.11.2");
    expect(catalog[58]?.date).toBe("2026-08-31");
    expect(catalog[59]?.version).toBe("0.11.0");
    expect(catalog[59]?.date).toBe("2026-08-30");
    expect(catalog[60]?.version).toBe("0.10.9");
    expect(catalog[60]?.date).toBe("2026-08-28");
    expect(catalog[61]?.version).toBe("0.10.8");
    expect(catalog[61]?.date).toBe("2026-08-26");
    expect(catalog[62]?.version).toBe("0.10.7");
    expect(catalog[62]?.date).toBe("2026-08-25");
    expect(catalog[63]?.version).toBe("0.10.6");
    expect(catalog[63]?.date).toBe("2026-08-25");
    expect(catalog[64]?.version).toBe("0.10.5");
    expect(catalog[64]?.date).toBe("2026-08-25");
    expect(catalog[65]?.version).toBe("0.10.4");
    expect(catalog[65]?.date).toBe("2026-08-25");
    expect(catalog[66]?.version).toBe("0.10.3");
    expect(catalog[66]?.date).toBe("2026-08-25");
    expect(catalog[67]?.version).toBe("0.10.2");
    expect(catalog[67]?.date).toBe("2026-08-24");
    expect(catalog[68]?.version).toBe("0.10.1");
    expect(catalog[68]?.date).toBe("2026-08-24");
    expect(catalog[69]?.version).toBe("0.10.0");
    expect(catalog[69]?.date).toBe("2026-08-21");
    expect(catalog[70]?.version).toBe("0.9.1");
    expect(catalog[70]?.date).toBe("2026-08-20");
    expect(catalog[71]?.version).toBe("0.9.0");
    expect(catalog[71]?.date).toBe("2026-08-20");
    expect(catalog[72]?.version).toBe("0.8.1");
    expect(catalog[72]?.date).toBe("2026-08-19");
    expect(catalog[73]?.version).toBe("0.8.0");
    expect(catalog[73]?.date).toBe("2026-08-17");
    expect(catalog[74]?.version).toBe("0.7.0");
    expect(catalog[74]?.date).toBe("2026-08-15");
    expect(catalog[75]?.version).toBe("0.6.0");
    expect(catalog[75]?.date).toBe("2026-08-14");
    expect(catalog[76]?.version).toBe("0.5.11");
    expect(catalog[76]?.date).toBe("2026-08-13");
    expect(catalog[77]?.version).toBe("0.5.10");
    expect(catalog[77]?.date).toBe("2026-08-13");
    expect(catalog[78]?.version).toBe("0.5.9");
    expect(catalog[78]?.date).toBe("2026-08-13");
    expect(catalog[79]?.version).toBe("0.5.8");
    expect(catalog[79]?.date).toBe("2026-08-12");
    expect(catalog[80]?.version).toBe("0.5.7");
    expect(catalog[80]?.date).toBe("2026-08-12");
    expect(catalog[81]?.version).toBe("0.5.6");
    expect(catalog[81]?.date).toBe("2026-08-11");
    expect(catalog[82]?.version).toBe("0.5.5");
    expect(catalog[82]?.date).toBe("2026-08-11");
    expect(catalog[83]?.version).toBe("0.5.4");
    expect(catalog[83]?.date).toBe("2026-08-08");
    expect(catalog[84]?.version).toBe("0.5.0");
    expect(catalog[84]?.date).toBe("2026-08-07");
    expect(catalog[85]?.version).toBe("0.4.3");
    expect(catalog[85]?.date).toBe("2026-08-05");
    expect(catalog[86]?.version).toBe("0.4.2");
    expect(catalog[86]?.date).toBe("2026-08-03");
    expect(catalog[87]?.version).toBe("0.4.1");
    expect(catalog[87]?.date).toBe("2026-08-02");
    expect(catalog[88]?.version).toBe("0.4.0");
    expect(catalog[88]?.date).toBe("2026-08-01");
    expect(catalog[89]?.version).toBe("0.3.0");
    expect(catalog[89]?.date).toBe("2026-07-31");
    expect(catalog[90]?.version).toBe("0.2.11");
    expect(catalog[90]?.date).toBe("2026-07-31");
    expect(catalog[91]?.version).toBe("0.2.10");
    expect(catalog[91]?.date).toBe("2026-07-30");
    expect(catalog[92]?.version).toBe("0.2.8");
    expect(catalog[92]?.date).toBe("2026-07-29");
    expect(catalog[93]?.version).toBe("0.2.7");
    expect(catalog[93]?.date).toBe("2026-07-28");
    expect(catalog[94]?.version).toBe("0.2.6");
    expect(catalog[94]?.date).toBe("2026-07-28");
    expect(catalog[95]?.version).toBe("0.2.5");
    expect(catalog[95]?.date).toBe("2026-07-28");
    expect(catalog[96]?.version).toBe("0.2.4");
    expect(catalog[96]?.date).toBe("2026-07-28");
    expect(catalog[97]?.version).toBe("0.2.3");
    expect(catalog[97]?.date).toBe("2026-07-28");
    expect(catalog[98]?.version).toBe("0.2.2");
    expect(catalog[98]?.date).toBe("2026-07-27");
    expect(catalog[99]?.version).toBe("0.2.1");
    expect(catalog[99]?.date).toBe("2026-07-27");
    expect(catalog[100]?.version).toBe("0.2.0");
    expect(catalog[100]?.date).toBe("2026-07-27");
    expect(catalog[101]?.version).toBe("0.1.1");
    expect(catalog[101]?.date).toBe("2026-07-26");
    expect(catalog[25]).toBe(upstream[cutoffIndex]);
    expect(catalog.slice(25)).toEqual(upstream.slice(cutoffIndex));
    const visibleVersions = catalog.map((entry) => entry.version);
    const plusVersions = new Set(catalog.slice(0, 25).map((entry) => entry.version));
    for (const entry of upstream.slice(0, cutoffIndex)) {
      // Plus 0.15.9 shares an upstream version string but must use Plus notes.
      expect(catalog).not.toContain(entry);
      expect(visibleVersions.filter((version) => version === entry.version)).toHaveLength(
        plusVersions.has(entry.version) ? 1 : 0,
      );
    }
  });

  it("keeps locale version lists and highlight counts aligned", () => {
    const en = CHANGELOG.en;
    for (const locale of locales) {
      const catalog = CHANGELOG[locale];
      expect(catalog.map((entry) => entry.version)).toEqual(en.map((entry) => entry.version));
      expect(catalog.map((entry) => entry.highlights.length)).toEqual(
        en.map((entry) => entry.highlights.length),
      );
    }
  });

  it.each(locales)("shares the lazy and synchronous catalog object for %s", async (locale) => {
    const catalog = await loadChangelogCatalog(locale);
    expect(catalog).toBe(CHANGELOG[locale]);
    expect(await loadChangelogCatalog(locale)).toBe(catalog);
    expect(withPlusEntries(locale, upstreamCatalogs[locale])).toBe(catalog);
  });

  it("cuts by position and leaves the upstream array unchanged", () => {
    const upstream: ChangelogEntry[] = [
      { version: "0.1.0", highlights: ["Before cutoff"] },
      { version: PLUS_UPSTREAM_CUTOFF, highlights: ["Cutoff"] },
      { version: "9.0.0", highlights: ["After cutoff"] },
    ];
    const before = structuredClone(upstream);
    expect(withPlusEntries("en", upstream).map((entry) => entry.version)).toEqual([
      "0.15.31", "0.15.30", "0.15.29", "0.15.28", "0.15.27", "0.15.26", "0.15.25", "0.15.24", "0.15.23", "0.15.22", "0.15.21", "0.15.20", "0.15.19", "0.15.18", "0.15.17", "0.15.16", "0.15.15", "0.15.14", "0.15.13", "0.15.12", "0.15.11", "0.15.10", "0.15.9", "0.15.8", "0.15.7", PLUS_UPSTREAM_CUTOFF, "9.0.0",
    ]);
    expect(upstream).toEqual(before);
  });

  it("retains the cutoff when it is the first upstream entry", () => {
    const upstream: ChangelogEntry[] = [
      { version: PLUS_UPSTREAM_CUTOFF, highlights: ["Cutoff"] },
      { version: "0.15.5", highlights: ["Older release"] },
    ];
    const catalog = withPlusEntries("en", upstream);
    expect(catalog.map((entry) => entry.version)).toEqual([
      "0.15.31", "0.15.30", "0.15.29", "0.15.28", "0.15.27", "0.15.26", "0.15.25", "0.15.24", "0.15.23", "0.15.22", "0.15.21", "0.15.20", "0.15.19", "0.15.18", "0.15.17", "0.15.16", "0.15.15", "0.15.14", "0.15.13", "0.15.12", "0.15.11", "0.15.10", "0.15.9", "0.15.8", "0.15.7", PLUS_UPSTREAM_CUTOFF, "0.15.5",
    ]);
    expect(catalog[25]).toBe(upstream[0]);
  });

  it("isolates cached results by upstream array and locale", () => {
    const upstream: ChangelogEntry[] = [{ version: PLUS_UPSTREAM_CUTOFF, highlights: ["Cutoff"] }];
    const en = withPlusEntries("en", upstream);
    const zh = withPlusEntries("zh-CN", upstream);
    expect(withPlusEntries("en", upstream)).toBe(en);
    expect(withPlusEntries("zh-CN", upstream)).toBe(zh);
    expect(zh).not.toBe(en);
    expect(zh[0]?.highlights).toEqual(CHANGELOG["zh-CN"][0]?.highlights);
    expect(zh[0]?.highlights).not.toEqual(en[0]?.highlights);
    expect(withPlusEntries("en", [...upstream])).not.toBe(en);
  });

  it("shows only Plus entries when the upstream cutoff is missing", () => {
    const upstream: ChangelogEntry[] = [{ version: "0.16.1", highlights: ["New upstream release"] }];
    const catalog = withPlusEntries("en", upstream);
    expect(catalog.map((entry) => entry.version)).toEqual(["0.15.31", "0.15.30", "0.15.29", "0.15.28", "0.15.27", "0.15.26", "0.15.25", "0.15.24", "0.15.23", "0.15.22", "0.15.21", "0.15.20", "0.15.19", "0.15.18", "0.15.17", "0.15.16", "0.15.15", "0.15.14", "0.15.13", "0.15.12", "0.15.11", "0.15.10", "0.15.9", "0.15.8", "0.15.7"]);
    expect(withPlusEntries("en", upstream)).toBe(catalog);
    expect(withPlusEntries("en", []).map((entry) => entry.version)).toEqual(["0.15.31", "0.15.30", "0.15.29", "0.15.28", "0.15.27", "0.15.26", "0.15.25", "0.15.24", "0.15.23", "0.15.22", "0.15.21", "0.15.20", "0.15.19", "0.15.18", "0.15.17", "0.15.16", "0.15.15", "0.15.14", "0.15.13", "0.15.12", "0.15.11", "0.15.10", "0.15.9", "0.15.8", "0.15.7"]);
  });
});
