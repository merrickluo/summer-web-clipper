import { useRef, useState } from "react";
import { Doc, parseDocument } from "@lib/readbility";
import { summaryQueryOptions } from "@lib/summary-query";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BiRefresh, BiReset } from "react-icons/bi";
import { loadPublicSettings } from "@lib/settings";
import { sendMessage } from "@lib/browser";
import { availableExporters } from "@lib/exporters";
import Summary from "@components/summary";
import CopyButton from "@components/copy_button";
import ExportBar, { type ExportStatus } from "@components/export_bar";
import IconButton from "@components/icon_button";
import { PanelBody, PanelFooter } from "@components/panel";
import { summarizerMeta, type SummaryResult } from "@lib/summarizers/meta";

const RE_YOUTUBE =
  /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;

const fetchDoc = async (): Promise<Doc> => {
  const isYoutube = RE_YOUTUBE.test(window.location.href);
  return parseDocument(isYoutube);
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

interface ExportParams {
  exporterId: string;
  doc?: Doc;
  summary?: string;
}

const doExport = async ({ exporterId, doc, summary }: ExportParams) => {
  return await sendMessage({
    action: "export",
    payload: {
      exporterId,
      doc: doc,
      summary: summary,
    },
  });
};

const Main = () => {
  const doc = useQuery({ queryKey: ["doc"], queryFn: fetchDoc, retry: false });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: loadPublicSettings,
    retry: false,
  });

  const summary = useQuery({
    queryKey: ["summary", doc.data?.url],
    queryFn: () => fetchSummary(doc.data),
    ...summaryQueryOptions(settings?.general?.autoSummary, doc.data),
  });

  const [status, setStatus] = useState<ExportStatus>();
  const exporting = useRef(false);
  const mutation = useMutation({ mutationFn: doExport });

  const handleExport = (exporterId: string) => {
    if (exporting.current) {
      return;
    }

    if (!doc.data) {
      setStatus({ type: "error", message: "Page is not parsed yet." });
      return;
    }

    const name =
      availableExporters.find(({ id }) => id === exporterId)?.name ??
      exporterId;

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

  return (
    <div className="swc:flex swc:flex-col swc:flex-1 swc:min-h-0 swc:p-3">
      <div className="swc:flex swc:shrink-0 swc:justify-between swc:items-start swc:gap-2">
        <div className="swc:min-w-0">
          <h1 className="swc:p-0 swc:text-base swc:font-bold swc:ml-1 swc:mt-1 swc:min-w-0 swc:line-clamp-2">
            {doc.isLoading
              ? "Parsing page..."
              : doc.isError
                ? "Failed to parse page."
                : doc.data?.title}
          </h1>
          {doc.isError && (
            <p className="swc:text-xs swc:text-red-600 swc:ml-1 swc:mt-0.5 swc:line-clamp-1">
              {(doc.error as Error)?.message}
            </p>
          )}
        </div>
        <div className="swc:flex swc:items-start">
          <CopyButton text={summary.data?.summary} />
          {doc.isError ? (
            <IconButton
              label="Retry"
              disabled={doc.isFetching}
              onClick={() => doc.refetch()}
            >
              <BiReset className="swc:w-6 swc:h-6" />
            </IconButton>
          ) : (
            <IconButton
              label="Regenerate summary"
              disabled={!doc.data || summary.isFetching}
              onClick={() => summary.refetch()}
            >
              <BiRefresh
                className={`swc:w-6 swc:h-6 ${
                  summary.isFetching ? "swc:animate-spin" : ""
                }`}
              />
            </IconButton>
          )}
        </div>
      </div>
      <PanelBody className="swc:mt-2">
        <div className="swc:text-base swc:bg-white swc:p-2 swc:rounded-lg swc:border-1 swc:border-gray-300">
          <Summary
            summary={summary}
            valid={!!settings?.selectedSummarizer}
            auto={settings?.general?.autoSummary ?? false}
            meta={summarizerMeta(settings)}
          />
        </div>
      </PanelBody>
      <PanelFooter className="swc:pt-3">
        <ExportBar
          exporters={availableExporters}
          onExport={handleExport}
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
