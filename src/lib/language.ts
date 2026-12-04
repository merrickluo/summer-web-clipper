export const DEFAULT_LANGUAGE = "en";

// Settings, providers and the prompt all expect a bare ISO 639-1 code.
// chrome.i18n reports "und" when it cannot tell; <html lang> and YouTube
// caption tracks are BCP-47 ("en-US", "pt-BR").
const isCode = (value: string): boolean => value !== "" && value !== "und";

export const baseTag = (tag: string): string =>
  tag.trim().toLowerCase().split(/[-_]/)[0];

export const resolveLanguage = (
  detected: ReadonlyArray<{ language: string }>,
  htmlLang: string,
): string =>
  [...detected.map(({ language }) => language), htmlLang]
    .map(baseTag)
    .find(isCode) ?? DEFAULT_LANGUAGE;
