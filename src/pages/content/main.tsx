import { useRef, useState } from "react";
import { Doc, parseDocument } from "@lib/readbility";
import { summaryQueryOptions } from "@lib/summary-query";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BiRefresh, BiReset } from "react-icons/bi";
import { loadPublicSettings } from "@lib/settings";
import { sendMessage, streamSummary, type StreamSummaryOptions } from "@lib/browser";
import { executeExport, type ExportParams } from "@lib/export-client";
import { availableExporters, findExporter } from "@lib/exporters";
import Summary from "@components/summary";
import CopyButton from "@components/copy_button";
import ExportBar, { type ExportStatus } from "@components/export_bar";
import IconButton from "@components/icon_button";
import { PanelBody, PanelFooter } from "@components/panel";
import { summarizerMeta, type SummaryResult } from "@lib/summarizers/meta";
import { currentUrl } from "./window";

const RE_YOUTUBE =
  /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;

const fetchDoc = async (): Promise<Doc> => {
  const url = currentUrl();
  const isYoutube = RE_YOUTUBE.test(url);
  return parseDocument(isYoutube, url);
};

const fetchSummary = async (
  doc: Doc | undefined,
  options?: StreamSummaryOptions,
): Promise<SummaryResult> => {
  if (!doc) {
    throw new Error("cannot summarize before the document is parsed");
  }

  return await streamSummary(doc, options);
};

const Main = () => {
  const doc = useQuery({ queryKey: ["doc"], queryFn: fetchDoc, retry: false });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: loadPublicSettings,
    retry: false,
    refetchOnMount: "always",
  });

  const [streamingText, setStreamingText] = useState("");
  const streamRequestId = useRef(0);

  const summary = useQuery({
    queryKey: ["summary", doc.data?.url],
    queryFn: async ({ signal }) => {
      const requestId = ++streamRequestId.current;
      let accumulated = "";
      let frameId: number | undefined;

      const flush = () => {
        frameId = undefined;
        if (streamRequestId.current === requestId) {
          setStreamingText(accumulated);
        }
      };

      const cancelFrame = () => {
        if (frameId !== undefined && typeof cancelAnimationFrame === "function") {
          cancelAnimationFrame(frameId);
          frameId = undefined;
        }
      };

      setStreamingText("");

      try {
        return await fetchSummary(doc.data, {
          signal,
          onChunk: (delta) => {
            accumulated += delta;
            if (typeof requestAnimationFrame === "function") {
              if (frameId === undefined) {
                frameId = requestAnimationFrame(flush);
              }
            } else if (streamRequestId.current === requestId) {
              setStreamingText(accumulated);
            }
          },
        });
      } finally {
        cancelFrame();
      }
    },
    ...summaryQueryOptions(settings?.general?.autoSummary, doc.data),
  });

  const completedSummary =
    summary.isFetching && streamingText ? undefined : summary.data?.summary;

  const [status, setStatus] = useState<ExportStatus>();
  const exporting = useRef(false);
  const mutation = useMutation({
    mutationFn: (params: ExportParams) => executeExport(params),
  });
  const meta = summarizerMeta(settings);

  const handleExport = (exporterId: string) => {
    if (exporting.current) {
      return;
    }

    if (!doc.data) {
      setStatus({ type: "error", message: "Page is not parsed yet." });
      return;
    }

    const name = findExporter(exporterId).name;

    exporting.current = true;
    setStatus(undefined);
    mutation.mutate(
      { exporterId, doc: doc.data, summary: completedSummary },
      {
        onSuccess: () => setStatus({ type: "success", message: `Saved to ${name}` }),
        onError: (error) =>
          setStatus({ type: "error", message: (error as Error).message }),
        onSettled: () => {
          exporting.current = false;
        },
      },
    );
  };

  const enabledExporters = settings
    ? availableExporters.filter(({ id }) =>
        settings.enabledExporters.includes(id),
      )
    : [];

  return (
    <div className="flex flex-col flex-1 min-h-0 p-3">
      <div className="flex shrink-0 justify-between items-start gap-2">
        <div className="min-w-0">
          <h1 className="p-0 text-base font-bold ml-1 mt-1 min-w-0 line-clamp-2">
            {doc.isLoading
              ? "Parsing page..."
              : doc.isError
                ? "Failed to parse page."
                : doc.data?.title}
          </h1>
          {doc.isError && (
            <p className="text-xs text-red-600 dark:text-red-400 ml-1 mt-0.5 line-clamp-1">
              {(doc.error as Error)?.message}
            </p>
          )}
        </div>
        <div className="flex items-start">
          <CopyButton text={completedSummary} />
          {doc.isError ? (
            <IconButton
              label="Retry"
              disabled={doc.isFetching}
              onClick={() => doc.refetch()}
            >
              <BiReset className="w-6 h-6" />
            </IconButton>
          ) : (
            <IconButton
              label="Regenerate summary"
              disabled={!doc.data || summary.isFetching}
              onClick={() => summary.refetch()}
            >
              <BiRefresh
                className={`w-6 h-6 ${
                  summary.isFetching ? "animate-spin" : ""
                }`}
              />
            </IconButton>
          )}
        </div>
      </div>
      <PanelBody className="mt-2">
        <div className="text-base bg-white p-2 rounded-lg border-1 border-gray-300 dark:bg-gray-800 dark:border-gray-700">
          <Summary
            summary={summary}
            auto={settings?.general?.autoSummary ?? false}
            meta={meta}
            streamingText={streamingText}
          />
        </div>
      </PanelBody>
      <PanelFooter className="pt-3">
        <ExportBar
          exporters={enabledExporters}
          loading={!settings}
          onExport={handleExport}
          onOpenSettings={() => {
            void sendMessage({ action: "open_options" });
          }}
          pendingExporterId={
            mutation.isPending ? mutation.variables?.exporterId : undefined
          }
          status={status}
        />
      </PanelFooter>
    </div>
  );
};

export default Main;
