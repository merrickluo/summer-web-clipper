import ClaudeSettings from "@components/settings/summarizers/claude";
import GeminiSettings from "@components/settings/summarizers/gemini";
import OpenAISettings from "@components/settings/summarizers/openai";
import { providerDefaults } from "./summarizers/meta";
import type { Settings } from "./settings";

export const availableSummarizers = [
  { id: "claude", name: providerDefaults.claude.name, SettingsComp: ClaudeSettings },
  { id: "openai", name: providerDefaults.openai.name, SettingsComp: OpenAISettings },
  { id: "gemini", name: providerDefaults.gemini.name, SettingsComp: GeminiSettings },
];

export const selectedSummarizer = (settings: Settings) => {
  return availableSummarizers.find(
    ({ id }) => id === settings.selectedSummarizer,
  );
};
