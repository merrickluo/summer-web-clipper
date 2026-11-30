import { Doc, parseDocument } from "@lib/readbility";
import { canAutoSummarize } from "@lib/summary-query";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BiRefresh } from "react-icons/bi";
import { loadSettings } from "@lib/settings";
import { sendMessage } from "@lib/browser";
import { availableExporters } from "@lib/exporters";
import { exportStatus } from "@lib/exporters/status";
import Summary from "@components/summary";

const RE_YOUTUBE =
  /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;

const fetchDoc = async (): Promise<Doc> => {
  const isYoutube = RE_YOUTUBE.test(window.location.href);
  return parseDocument(isYoutube);
};

const fetchSummary = async (doc: Doc | undefined) => {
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
    queryFn: loadSettings,
    retry: false,
  });

  const summary = useQuery({
    queryKey: ["summary", doc.data?.url],
    queryFn: () => fetchSummary(doc.data),
    enabled: canAutoSummarize(settings?.general?.autoSummary, doc.data),
  });

  const mutation = useMutation({ mutationFn: doExport });
  const status = exportStatus({
    isPending: mutation.isPending,
    isSuccess: mutation.isSuccess,
    error: mutation.error,
  });
  const pending = status.state === "pending";

  return (
    <div className="swc:p-3 swc:overflow-y-auto swc:flex swc:flex-col">
      <div className="swc:flex swc:justify-between swc:items-end">
        <h1 className="swc:p-0 swc:text-base swc:font-bold swc:ml-1 swc:mt-1">
          {doc.isLoading
            ? "Parsing page..."
            : doc.isError
              ? "Failed to parse page."
              : doc.data?.title}
        </h1>
        <BiRefresh
          onClick={() => {
            if (doc.data) {
              summary.refetch();
            }
          }}
          className={`swc:w-6 swc:h-6 hover:swc:text-blue-600 swc:mr-2 ${
            summary.isFetching ? "swc:animate-spin" : ""
          }`}
        />
      </div>
      <div className="swc:flex-1 swc:text-base swc:bg-white swc:mt-2 swc:p-2 swc:rounded-lg swc:border-1 swc:border-gray-300">
        <Summary
          summary={summary}
          valid={!!settings?.selectedSummarizer}
          auto={settings?.general?.autoSummary}
        />
      </div>
      <div className="swc:mt-6 swc:mb-3 swc:mr-3 swc:flex swc:justify-end swc:items-center">
        {status.state === "error" && (
          <p role="alert" className="swc:text-sm swc:text-red-500 swc:mr-auto">
            {status.message}
          </p>
        )}
        <p
          className={`swc:text-sm ${
            status.state === "success"
              ? "swc:text-green-600"
              : "swc:text-gray-300"
          }`}
        >
          {status.state === "success" ? "Clip saved." : "Save clip to..."}
        </p>
        <>
          {availableExporters.map((exp) => (
            <exp.Icon
              key={exp.id}
              aria-disabled={pending}
              onClick={() => {
                if (pending) {
                  return;
                }
                mutation.mutate({
                  exporterId: exp.id,
                  doc: doc.data,
                  summary: summary.data,
                });
              }}
              className={`swc:w-6 swc:h-6 swc:ml-3 ${
                pending
                  ? "swc:opacity-50 swc:cursor-not-allowed"
                  : "hover:swc:text-blue-600"
              }`}
            />
          ))}
        </>
      </div>
    </div>
  );
};

export default Main;
