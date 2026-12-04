import { baseTag, resolveLanguage } from "./language";

describe("baseTag", () => {
  test("takes the base language before a region subtag", () => {
    expect(baseTag("en-US")).toBe("en");
    expect(baseTag("pt_BR")).toBe("pt");
  });

  test("lowercases and trims", () => {
    expect(baseTag("  de-AT  ")).toBe("de");
    expect(baseTag("FR")).toBe("fr");
  });
});

describe("resolveLanguage", () => {
  test("prefers the first code chrome detected", () => {
    expect(
      resolveLanguage([{ language: "es" }, { language: "en" }], "en"),
    ).toBe("es");
  });

  test("falls back to the html lang when detection is undetermined", () => {
    expect(resolveLanguage([{ language: "und" }], "de")).toBe("de");
  });

  test("falls back to the html lang when nothing was detected", () => {
    expect(resolveLanguage([], "fr")).toBe("fr");
  });

  test("takes the base of a regional html lang", () => {
    expect(resolveLanguage([], "zh-Hant-TW")).toBe("zh");
  });

  test("falls back to en when both sources are unknown", () => {
    expect(resolveLanguage([{ language: "und" }], "")).toBe("en");
    expect(resolveLanguage([{ language: "" }], "und")).toBe("en");
  });
});
