import {
  addConnectListener,
  addMessageListener,
  BackgroundMessage,
  createOptionsButton,
  MessageResponse,
  openNewTab,
  SUMMARIZE_PORT_NAME,
  SummarizePortMessage,
  SummarizePortRequest,
  toggleOrInjectContent,
} from "@lib/browser";
import { Doc } from "@lib/readbility";
import { FetchModelsParams, refreshProviderModels } from "@lib/models/remote";
import { isObsidianUri } from "@lib/obsidian";
import { DEFAULT_TIMEOUT_SECONDS, loadSettings } from "@lib/settings";
import { findSummarizer } from "@lib/summarizers";
import { resolveSummaryWordLimit } from "@lib/summarizers/utils";
import JoplinExporter from "@lib/exporters/joplin";
import ObsidianExporter from "@lib/exporters/obsidian";
import OrgModeExporter from "@lib/exporters/orgmode";

const availableExporters = [OrgModeExporter, JoplinExporter, ObsidianExporter];

const formatError = (error: unknown): string => {
  if (typeof error === "string") {
    return error;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "unknown error";
};

interface DoSummarizeCallbacks {
  onChunk?: (delta: string) => void;
  signal?: AbortSignal;
}

const doSummarize = async (doc: Doc, callbacks: DoSummarizeCallbacks = {}) => {
  const settings = await loadSettings();

  const summarizer = findSummarizer(settings.selectedSummarizer);
  if (!summarizer) {
    throw new Error("no available summarizer");
  }

  const providerSettings = settings.summarizers?.[summarizer.id] ?? {};
  const summary = await summarizer.summarize(doc, {
    ...providerSettings,
    language: settings.general?.language ?? providerSettings.language,
    systemPrompt: settings.general?.systemPrompt,
    wordLimit: resolveSummaryWordLimit(settings.general?.wordLimit),
    stream: Boolean(settings.general?.stream),
    timeoutMs:
      (settings.general?.timeout ?? DEFAULT_TIMEOUT_SECONDS) * 1000,
    onChunk: callbacks.onChunk,
    signal: callbacks.signal,
  });

  return { summary };
};

interface ExportPayload {
  exporterId: string;
  doc: Doc;
  summary?: string;
}

const doExport = async ({ exporterId, doc, summary }: ExportPayload) => {
  const settings = await loadSettings();

  const exporter = availableExporters.find(({ id }) => id === exporterId);
  if (!exporter) {
    throw new Error("no matching exporter found");
  }

  return exporter.export(
    { doc, summary },
    settings.exporters?.[exporterId] ?? {},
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
        payload = await doExport(msg.payload);
        break;
      case "open_options":
        await chrome.runtime.openOptionsPage();
        break;
      case "fetch_models":
        payload = await doFetchModels(msg.payload);
        break;
      case "open_url": {
        const url = msg.payload?.url;
        if (!isObsidianUri(url)) {
          throw new Error("unsupported export URI");
        }
        await openNewTab(url);
        break;
      }
    }

    sendResponse({ type: "success", payload });
  } catch (e) {
    return sendResponse({ type: "error", payload: formatError(e) });
  }
};

addMessageListener((msg, _, sendResponse) => {
  handleMessageAsync(msg, sendResponse);
  // indicates we need to call sendResponse asynchronously
  return true;
});

addConnectListener((port) => {
  if (port.name !== SUMMARIZE_PORT_NAME) {
    return;
  }

  let disconnected = false;
  let started = false;
  const controller = new AbortController();

  const post = (message: SummarizePortMessage) => {
    if (disconnected) {
      return;
    }
    try {
      port.postMessage(message);
    } catch {
      disconnected = true;
      controller.abort();
    }
  };

  port.onDisconnect.addListener(() => {
    disconnected = true;
    controller.abort();
  });

  port.onMessage.addListener((msg: SummarizePortRequest) => {
    if (started || msg?.action !== "summarize") {
      return;
    }
    started = true;

    void doSummarize(msg.payload as Doc, {
      onChunk: (delta) => post({ type: "chunk", delta }),
      signal: controller.signal,
    }).then(
      ({ summary }) => post({ type: "done", summary }),
      (error) => {
        if (!disconnected && !controller.signal.aborted) {
          post({ type: "error", payload: formatError(error) });
        }
      },
    );
  });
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
