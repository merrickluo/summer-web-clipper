import { useRef, useState } from "react";
import { Doc, parseDocument } from "@lib/readbility";
import { summaryQueryOptions } from "@lib/summary-query";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BiRefresh, BiReset } from "react-icons/bi";
import { loadPublicSettings } from "@lib/settings";
import { sendMessage } from "@lib/browser";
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

const fetchSummary = async (doc: Doc | undefined): Promise<SummaryResult> => {
  if (!doc) {
    throw new Error("cannot summarize before the document is parsed");
  }

  return await sendMessage({
    action: "summarize",
    payload: doc,
  });
};

const Main = () => {
  const doc = useQuery({ queryKey: ["doc"], queryFn: fetchDoc, retry: false });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: loadPublicSettings,
    retry: false,
    refetchOnMount: "always",
  });

  const summary = useQuery({
    queryKey: ["summary", doc.data?.url],
    queryFn: () => fetchSummary(doc.data),
    ...summaryQueryOptions(settings?.general?.autoSummary, doc.data),
  });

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
      { exporterId, doc: doc.data, summary: summary.data?.summary },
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
            <p className="text-xs text-red-600 ml-1 mt-0.5 line-clamp-1">
              {(doc.error as Error)?.message}
            </p>
          )}
        </div>
        <div className="flex items-start">
          <CopyButton text={summary.data?.summary} />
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
        <div className="text-base bg-white p-2 rounded-lg border-1 border-gray-300">
          <Summary
            summary={summary}
            auto={settings?.general?.autoSummary ?? false}
            meta={meta}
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
