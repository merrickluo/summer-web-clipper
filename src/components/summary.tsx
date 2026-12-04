import { UseQueryResult } from "@tanstack/react-query";

import { sendMessage } from "@lib/browser";
import {
  formatSummaryMeta,
  type SummaryMeta,
  type SummaryResult,
} from "@lib/summarizers/meta";
import { summaryState } from "@lib/summary-state";
import Markdown from "./markdown";

const openOptions = () => {
  void sendMessage({ action: "open_options" });
};

const Summary = ({
  summary,
  auto,
  meta,
  streamingText,
  onOpenSettings = openOptions,
}: {
  summary: UseQueryResult<SummaryResult>;
  auto: boolean;
  meta?: SummaryMeta;
  streamingText?: string;
  onOpenSettings?: () => void;
}) => {
  const { error, data, isFetching, isFetched } = summary;
  const metaLine = formatSummaryMeta(meta);
  const state = summaryState({
    meta,
    auto,
    isFetched,
    isFetching,
    streamingText,
    error,
    data,
  });

  const openSettings = (
    <button
      type="button"
      aria-label="Open settings"
      title="Open settings"
      onClick={onOpenSettings}
      className="mt-2 px-2.5 py-1 rounded-md text-sm font-medium text-gray-700 bg-white border border-gray-300 cursor-pointer hover:bg-gray-50 hover:text-blue-600 hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      Open settings
    </button>
  );

  const body = () => {
    switch (state.type) {
      case "no-provider":
        return (
          <div className="flex flex-col items-start">
            <p className="text-sm text-gray-700">
              No summary provider selected, please check the settings.
            </p>
            {openSettings}
          </div>
        );
      case "auto-off":
        return (
          <p>Auto generation disabled, click refresh to generate summary.</p>
        );
      case "error":
        return (
          <div className="flex flex-col items-start">
            <div
              role="alert"
              className="w-full rounded-md bg-rose-50 border border-rose-200 px-2.5 py-2 text-sm text-rose-800"
            >
              {state.message}
            </div>
            {state.configError && openSettings}
          </div>
        );
      case "streaming":
        return (
          <div aria-busy="true" data-streaming="true">
            <Markdown text={state.text} />
            <span
              aria-hidden="true"
              className="inline-block w-1.5 h-3.5 mt-1 align-middle bg-gray-400 animate-pulse rounded-sm"
            />
          </div>
        );
      case "summary":
        return <Markdown text={state.text} />;
      default:
        return <p>Generating summary, please be patient...</p>;
    }
  };

  return (
    <div>
      {metaLine && (
        <p
          title={metaLine}
          className="mb-2 text-xs text-gray-500 truncate"
        >
          {metaLine}
        </p>
      )}
      {body()}
    </div>
  );
};

export default Summary;
