import type { ComponentType } from "react";

import type { SettingsFormProps } from "@components/types";
import type { ModelProviderId } from "@lib/models/catalog";
import ClaudeSettings from "./claude";
import GeminiSettings from "./gemini";
import OpenAISettings from "./openai";

// Keyed by provider id so a summarizer without a settings form fails to compile.
export const summarizerSettings: Record<
  ModelProviderId,
  ComponentType<SettingsFormProps>
> = {
  claude: ClaudeSettings,
  openai: OpenAISettings,
  gemini: GeminiSettings,
};
