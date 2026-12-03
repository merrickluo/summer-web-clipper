import {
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
      }),
    ).toEqual({
      selectedSummarizer: "claude",
      general: { autoSummary: true },
    });
  });

  test("drops provider api keys, exporters and unknown secret fields", () => {
    const publicView = publicSettings(settingsWithSecrets());

    expect(publicView).toEqual({
      selectedSummarizer: "claude",
      selectedModel: "claude-3",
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
    expect(JSON.stringify(publicView)).not.toContain(SECRET);
  });

  test("tolerates empty or partial settings", () => {
    expect(publicSettings({})).toEqual({
      selectedSummarizer: undefined,
      general: { autoSummary: undefined },
    });
    expect(publicSettings({ general: {} })).toEqual({
      selectedSummarizer: undefined,
      general: { autoSummary: undefined },
    });
    expect(publicSettings({ selectedSummarizer: "gemini" })).toEqual({
      selectedSummarizer: "gemini",
      general: { autoSummary: undefined },
    });
    expect(publicSettings(undefined as unknown as Settings)).toEqual({
      selectedSummarizer: undefined,
      general: { autoSummary: undefined },
    });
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
      general: { autoSummary: true },
    });
    expect(get).toHaveBeenCalled();
  });

  test("projects empty storage to an empty public view", async () => {
    const get = jest.fn().mockResolvedValue({});
    (globalThis as any).chrome = { storage: { local: { get } } };

    await expect(loadPublicSettings()).resolves.toEqual({
      selectedSummarizer: undefined,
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
});
