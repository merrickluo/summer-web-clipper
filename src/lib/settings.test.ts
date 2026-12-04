import {
  isExporterEnabled,
  loadPublicSettings,
  publicSettings,
  Settings,
  updateSettings,
} from "./settings";

const SECRET = "sk-live-super-secret";

const settingsWithSecrets = (): Settings =>
  ({
    selectedSummarizer: "claude",
    general: {
      autoSummary: true,
      token: SECRET,
      apiKey: SECRET,
    },
    summarizers: {
      claude: { apikey: SECRET, model: "claude-3" },
      gemini: { apikey: SECRET, token: SECRET },
    },
    exporters: {
      orgmode: { token: SECRET, template: "hidden" },
    },
    apiKey: SECRET,
    token: SECRET,
    secret: SECRET,
  }) as Settings;

describe("publicSettings", () => {
  test("keeps the fields the content script needs", () => {
    expect(
      publicSettings({
        selectedSummarizer: "claude",
        general: { autoSummary: true },
        exporters: { obsidian: { enabled: true } },
      }),
    ).toEqual({
      selectedSummarizer: "claude",
      enabledExporters: ["obsidian"],
      general: { autoSummary: true },
    });
  });

  test("drops provider api keys, exporters and unknown secret fields", () => {
    const publicView = publicSettings(settingsWithSecrets());

    expect(publicView).toEqual({
      selectedSummarizer: "claude",
      selectedModel: "claude-3",
      enabledExporters: ["orgmode"],
      general: { autoSummary: true },
    });
    expect(JSON.stringify(publicView)).not.toContain(SECRET);
    expect(publicView).not.toHaveProperty("summarizers");
    expect(publicView).not.toHaveProperty("exporters");
    expect(publicView).not.toHaveProperty("apiKey");
    expect(publicView).not.toHaveProperty("token");
    expect(publicView).not.toHaveProperty("secret");
    expect(publicView.general).not.toHaveProperty("apiKey");
    expect(publicView.general).not.toHaveProperty("token");
  });

  test("does not leak secrets carried inside scalar fields", () => {
    const publicView = publicSettings({
      selectedSummarizer: { apikey: SECRET },
      general: { autoSummary: { token: SECRET } },
    } as unknown as Settings);

    expect(publicView.selectedSummarizer).toBeUndefined();
    expect(publicView.general.autoSummary).toBeUndefined();
    expect(publicView.enabledExporters).toEqual([]);
    expect(JSON.stringify(publicView)).not.toContain(SECRET);
  });

  test("tolerates empty or partial settings", () => {
    expect(publicSettings({})).toEqual({
      selectedSummarizer: undefined,
      enabledExporters: [],
      general: { autoSummary: undefined },
    });
    expect(publicSettings({ general: {} })).toEqual({
      selectedSummarizer: undefined,
      enabledExporters: [],
      general: { autoSummary: undefined },
    });
    expect(publicSettings({ selectedSummarizer: "gemini" })).toEqual({
      selectedSummarizer: "gemini",
      enabledExporters: [],
      general: { autoSummary: undefined },
    });
  });
});

describe("isExporterEnabled", () => {
  test("returns false for unconfigured exporters", () => {
    expect(isExporterEnabled("obsidian", {})).toBe(false);
    expect(isExporterEnabled("orgmode", { exporters: {} })).toBe(false);
  });

  test("honors explicit enabled flags over legacy configuration", () => {
    const settings: Settings = {
      exporters: {
        orgmode: { template: "org-protocol://x", enabled: false },
        obsidian: { enabled: true },
      },
    };

    expect(isExporterEnabled("orgmode", settings)).toBe(false);
    expect(isExporterEnabled("obsidian", settings)).toBe(true);
  });

  test("treats previously configured exporters without an enabled flag as enabled", () => {
    const settings: Settings = {
      exporters: {
        orgmode: { template: "org-protocol://x?ref={url}" },
        joplin: { token: "tok" },
        obsidian: { vault: "Notes" },
      },
    };

    expect(isExporterEnabled("orgmode", settings)).toBe(true);
    expect(isExporterEnabled("joplin", settings)).toBe(true);
    expect(isExporterEnabled("obsidian", settings)).toBe(true);
  });
});

describe("updateSettings", () => {
  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("stores the shared system prompt under general", async () => {
    const set = jest.fn().mockResolvedValue(undefined);
    (globalThis as any).chrome = { storage: { local: { set } } };

    const updated = await updateSettings(
      { general: { autoSummary: true } },
      {
        type: "general/setSystemPrompt",
        payload: "Summarize in {{language}}",
      },
    );

    expect(updated.general).toEqual({
      autoSummary: true,
      systemPrompt: "Summarize in {{language}}",
    });
    expect(set).toHaveBeenCalledWith(updated);
  });

  test("keeps provider settings when storing the prompt", async () => {
    const set = jest.fn().mockResolvedValue(undefined);
    (globalThis as any).chrome = { storage: { local: { set } } };

    const updated = await updateSettings(
      {
        selectedSummarizer: "claude",
        general: { language: "en" },
        summarizers: { claude: { apikey: "key" } },
      },
      { type: "general/setSystemPrompt", payload: "Answer in {{language}}" },
    );

    expect(updated.selectedSummarizer).toBe("claude");
    expect(updated.summarizers).toEqual({ claude: { apikey: "key" } });
    expect(updated.general).toEqual({
      language: "en",
      systemPrompt: "Answer in {{language}}",
    });
  });

  test("stores the input word limit under general including 0 for unlimited", async () => {
    const set = jest.fn().mockResolvedValue(undefined);
    (globalThis as any).chrome = { storage: { local: { set } } };

    const custom = await updateSettings(
      { general: { autoSummary: true } },
      { type: "general/setWordLimit", payload: 5000 },
    );
    expect(custom.general).toEqual({ autoSummary: true, wordLimit: 5000 });

    const unlimited = await updateSettings(custom, {
      type: "general/setWordLimit",
      payload: 0,
    });
    expect(unlimited.general).toEqual({ autoSummary: true, wordLimit: 0 });

    const fallback = await updateSettings(unlimited, {
      type: "general/setWordLimit",
      payload: -5,
    });
    expect(fallback.general).toEqual({ autoSummary: true, wordLimit: 20000 });
    expect(set).toHaveBeenLastCalledWith(fallback);
  });
});

describe("loadPublicSettings", () => {
  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("projects the settings read from storage", async () => {
    const get = jest.fn().mockResolvedValue(settingsWithSecrets());
    (globalThis as any).chrome = { storage: { local: { get } } };

    await expect(loadPublicSettings()).resolves.toEqual({
      selectedSummarizer: "claude",
      selectedModel: "claude-3",
      enabledExporters: ["orgmode"],
      general: { autoSummary: true },
    });
    expect(get).toHaveBeenCalled();
  });

  test("projects empty storage to an empty public view", async () => {
    const get = jest.fn().mockResolvedValue({});
    (globalThis as any).chrome = { storage: { local: { get } } };

    await expect(loadPublicSettings()).resolves.toEqual({
      selectedSummarizer: undefined,
      enabledExporters: [],
      general: { autoSummary: undefined },
    });
  });
});

describe("updateSettings", () => {
  const set = jest.fn();

  beforeEach(() => {
    set.mockReset();
    (globalThis as any).chrome = { storage: { local: { set } } };
  });

  afterEach(() => {
    delete (globalThis as any).chrome;
  });

  test("merges Joplin exporter settings without touching other exporters", async () => {
    const settings: Settings = {
      exporters: {
        joplin: { port: 41184, token: "old" },
        orgmode: { template: "keep" },
      },
    };

    const updated = await updateSettings(settings, {
      type: "exporters/joplin/update",
      payload: { token: "new", notebookId: "nb1", template: "{url}" },
    });

    expect(updated.exporters?.joplin).toEqual({
      port: 41184,
      token: "new",
      notebookId: "nb1",
      template: "{url}",
    });
    expect(updated.exporters?.orgmode).toEqual({ template: "keep" });
    expect(set).toHaveBeenCalledWith(updated);
  });

  test("merges Obsidian exporter settings without touching other exporters", async () => {
    const settings: Settings = {
      exporters: {
        obsidian: { vault: "Main", useClipboard: true },
        joplin: { token: "keep" },
      },
    };

    const updated = await updateSettings(settings, {
      type: "exporters/obsidian/update",
      payload: { folder: "Clippings", useClipboard: false, silent: true },
    });

    expect(updated.exporters?.obsidian).toEqual({
      vault: "Main",
      folder: "Clippings",
      useClipboard: false,
      silent: true,
    });
    expect(updated.exporters?.joplin).toEqual({ token: "keep" });
    expect(set).toHaveBeenCalledWith(updated);
  });

  test("toggles an exporter's enabled state without losing its settings", async () => {
    const settings: Settings = {
      exporters: {
        obsidian: { vault: "Main", folder: "Clippings" },
      },
    };

    const updated = await updateSettings(settings, {
      type: "exporters/setEnabled",
      payload: { id: "obsidian", enabled: false },
    });

    expect(updated.exporters?.obsidian).toEqual({
      vault: "Main",
      folder: "Clippings",
      enabled: false,
    });
    expect(set).toHaveBeenCalledWith(updated);
  });

  test("stores shared stream setting under general without losing other fields", async () => {
    const settings: Settings = {
      general: { autoSummary: true, timeout: 30 },
    };

    const updated = await updateSettings(settings, {
      type: "general/setStream",
      payload: true,
    });

    expect(updated.general).toEqual({
      autoSummary: true,
      timeout: 30,
      stream: true,
    });
    expect(set).toHaveBeenCalledWith(updated);
  });
});
