import {
  addMessageListener,
  BackgroundMessage,
  createOptionsButton,
  MessageResponse,
  toggleOrInjectContent,
} from "@lib/browser";
import { Doc } from "@lib/readbility";
import { FetchModelsParams, refreshProviderModels } from "@lib/models/remote";
import { DEFAULT_TIMEOUT_SECONDS, loadSettings } from "@lib/settings";
import { summarizerMeta } from "@lib/summarizers/meta";
import JoplinExporter from "@lib/exporters/joplin";
import OrgModeExporter from "@lib/exporters/orgmode";
import ClaudeSummarizer from "@lib/summarizers/claude";
import GeminiSummarizer from "@lib/summarizers/gemini";
import OpenAISummarizer from "@lib/summarizers/openai";

const availableSummarizers = [
  ClaudeSummarizer,
  GeminiSummarizer,
  OpenAISummarizer,
];
const availableExporters = [OrgModeExporter, JoplinExporter];

const doSummarize = async (doc: Doc) => {
  const settings = await loadSettings();

  const summarizer = availableSummarizers.find(
    ({ id }) => id === settings.selectedSummarizer,
  );
  if (!summarizer) {
    throw new Error("no available summarizer");
  }

  const providerSettings = settings.summarizers?.[summarizer.id] ?? {};
  const summary = await summarizer.summarize(doc, {
    ...providerSettings,
    language: settings.general?.language ?? providerSettings.language,
    systemPrompt: settings.general?.systemPrompt,
    timeoutMs:
      (settings.general?.timeout ?? DEFAULT_TIMEOUT_SECONDS) * 1000,
  });
  const meta = summarizerMeta(settings);

  if (!meta) {
    throw new Error("no available summarizer");
  }

  return { summary, meta };
};

interface ExportPayload {
  exporterId: string;
  doc: Doc;
  summary: string;
}

const doExport = async (payload: ExportPayload) => {
  const settings = await loadSettings();
  const { exporterId, doc, summary } = payload;

  const exporter = availableExporters.find(({ id }) => id === exporterId);
  if (!exporter) {
    throw new Error("no matching exporter found");
  }

  return await exporter.export(
    { doc: doc, summary: summary },
    settings?.exporters?.[exporterId]
  );
};

const doFetchModels = async (payload: FetchModelsParams) => {
  const settings = await loadSettings();
  const providerSettings = settings.summarizers?.[payload.provider] ?? {};

  return refreshProviderModels({
    provider: payload.provider,
    apikey: payload.apikey ?? providerSettings.apikey,
    baseurl: payload.baseurl ?? providerSettings.baseurl,
  });
};

const handleMessageAsync = async (
  msg: BackgroundMessage,
  sendResponse: (response: MessageResponse) => void
) => {
  try {
    let payload: any;

    switch (msg.action) {
      case "summarize":
        payload = await doSummarize(msg.payload);

        break;
      case "export":
        payload = await doExport({
          exporterId: msg.payload.exporterId,
          doc: msg.payload.doc,
          summary: msg.payload.summary,
        });
        break;
      case "open_options":
        await chrome.runtime.openOptionsPage();
        break;
      case "fetch_models":
        payload = await doFetchModels(msg.payload);
        break;
    }

    sendResponse({ type: "success", payload });
  } catch (e) {
    let payload = "unknown error";

    if (typeof e === "string") {
      payload = e;
    } else if (e instanceof Error) {
      payload = e.message;
    }

    return sendResponse({ type: "error", payload: payload });
  }
};

addMessageListener((msg, _, sendResponse) => {
  handleMessageAsync(msg, sendResponse);
  // indicates we need to call sendResponse asynchronously
  return true;
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.id === undefined) {
    return;
  }

  toggleOrInjectContent(tab.id).catch((e) => {
    console.error("failed to toggle or inject content script", e);
  });
});

createOptionsButton().catch((e) => {
  console.error("failed to create options button", e);
});
