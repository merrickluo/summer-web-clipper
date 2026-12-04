import { localStorageGet, localStorageSet } from "./browser";
import { resolveSummaryWordLimit } from "./summarizers/utils";

export const DEFAULT_TIMEOUT_SECONDS = 30;

export interface Settings {
  selectedSummarizer?: string;
  summarizers?: Record<string, any>;
  exporters?: Record<string, any>;
  general?: Record<string, any>;
}

export type SettingsActionType =
  | "general/setAutoSummary"
  | "general/setLanguage"
  | "general/setTimeout"
  | "general/setWordLimit"
  | "general/setSystemPrompt"
  | "general/setStream"
  | "summarizers/select"
  | "summarizers/claude/setApikey"
  | "summarizers/claude/setClaudeModel"
  | "summarizers/gemini/setApikey"
  | "summarizers/gemini/setBaseurl"
  | "summarizers/gemini/setGeminiModel"
  | "summarizers/openai/update"
  | "exporters/setEnabled"
  | "exporters/orgmode/setTemplate"
  | "exporters/joplin/update"
  | "exporters/obsidian/update";

export interface SettingsAction {
  type: SettingsActionType;
  payload: any;
}

export const updateSettings = async (
  settings: Settings,
  action: SettingsAction
) => {
  switch (action.type) {
    case "general/setAutoSummary":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          autoSummary: action.payload,
        },
      };
      break;
    case "general/setLanguage":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          language: action.payload as string,
        },
      };
      break;
    case "general/setTimeout":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          timeout: action.payload as number,
        },
      };
      break;
    case "general/setWordLimit":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          wordLimit: resolveSummaryWordLimit(action.payload),
        },
      };
      break;
    case "general/setSystemPrompt":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          systemPrompt: action.payload as string,
        },
      };
      break;
    case "general/setStream":
      settings = {
        ...settings,
        general: {
          ...settings.general,
          stream: action.payload as boolean,
        },
      };
      break;
    case "summarizers/select":
      settings = {
        ...settings,
        selectedSummarizer: action.payload as string,
      };
      break;

    case "summarizers/claude/setApikey":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          claude: {
            ...settings.summarizers?.claude,
            apikey: action.payload as string,
          },
        },
      };

      break;
    case "summarizers/claude/setClaudeModel":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          claude: {
            ...settings.summarizers?.claude,
            model: action.payload as string,
          },
        },
      };

      break;
    case "summarizers/gemini/setApikey":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          gemini: {
            ...settings.summarizers?.gemini,
            apikey: action.payload as string,
          },
        },
      };

      break;
    case "summarizers/gemini/setBaseurl":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          gemini: {
            ...settings.summarizers?.gemini,
            baseurl: action.payload as string,
          },
        },
      };

      break;
    case "summarizers/gemini/setGeminiModel":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          gemini: {
            ...settings.summarizers?.gemini,
            model: action.payload as string,
          },
        },
      };

      break;
    case "summarizers/openai/update":
      settings = {
        ...settings,
        summarizers: {
          ...settings.summarizers,
          openai: {
            ...settings.summarizers?.openai,
            ...action.payload,
          },
        },
      };
      break;
    case "exporters/setEnabled": {
      const { id, enabled } = action.payload as {
        id: string;
        enabled: boolean;
      };
      settings = {
        ...settings,
        exporters: {
          ...settings.exporters,
          [id]: {
            ...settings.exporters?.[id],
            enabled,
          },
        },
      };
      break;
    }
    case "exporters/joplin/update":
      settings = {
        ...settings,
        exporters: {
          ...settings.exporters,
          joplin: {
            ...settings.exporters?.joplin,
            ...action.payload,
          },
        },
      };
      break;
    case "exporters/obsidian/update":
      settings = {
        ...settings,
        exporters: {
          ...settings.exporters,
          obsidian: {
            ...settings.exporters?.obsidian,
            ...action.payload,
          },
        },
      };
      break;
    case "exporters/orgmode/setTemplate":
      settings = {
        ...settings,
        exporters: {
          ...settings.exporters,
          orgmode: {
            ...settings.exporters?.orgmode,
            template: action.payload as string,
          },
        },
      };
      break;
  }

  await saveSettings(settings);
  return settings;
};

export const loadSettings = async (): Promise<Settings> => {
  return (await localStorageGet()) as Settings;
};

export interface PublicSettings {
  selectedSummarizer?: string;
  selectedModel?: string;
  enabledExporters: string[];
  general: {
    autoSummary?: boolean;
  };
}

const publicString = (value: unknown) =>
  typeof value === "string" ? value : undefined;

const publicBoolean = (value: unknown) =>
  typeof value === "boolean" ? value : undefined;

const hasLegacyExporterConfig = (
  id: string,
  config: Record<string, unknown>,
): boolean => {
  switch (id) {
    case "orgmode":
      return typeof config.template === "string" && config.template.trim() !== "";
    case "joplin":
      return typeof config.token === "string" && config.token.trim() !== "";
    case "obsidian":
      return Object.keys(config).some((key) => key !== "enabled");
    default:
      return false;
  }
};

export const isExporterEnabled = (id: string, settings: Settings): boolean => {
  const config = settings.exporters?.[id];
  if (!config || typeof config !== "object") {
    return false;
  }

  if (typeof config.enabled === "boolean") {
    return config.enabled;
  }

  return hasLegacyExporterConfig(id, config as Record<string, unknown>);
};

export const publicSettings = (settings: Settings): PublicSettings => {
  const selectedSummarizer = publicString(settings.selectedSummarizer);
  const selectedModel = selectedSummarizer
    ? publicString(settings.summarizers?.[selectedSummarizer]?.model)
    : undefined;
  const enabledExporters = Object.keys(settings.exporters ?? {}).filter((id) =>
    isExporterEnabled(id, settings),
  );

  return {
    selectedSummarizer,
    ...(selectedModel !== undefined ? { selectedModel } : {}),
    enabledExporters,
    general: {
      autoSummary: publicBoolean(settings.general?.autoSummary),
    },
  };
};

export const loadPublicSettings = async (): Promise<PublicSettings> => {
  return publicSettings(await loadSettings());
};

const saveSettings = async (settings: Settings) => {
  return localStorageSet(settings);
};
