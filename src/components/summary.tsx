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
  valid,
  auto,
  meta,
  onOpenSettings = openOptions,
}: {
  summary: UseQueryResult<SummaryResult>;
  valid: boolean;
  auto: boolean;
  meta?: SummaryMeta;
  onOpenSettings?: () => void;
}) => {
  const { error, data, isFetching, isFetched } = summary;
  const metaLine = formatSummaryMeta(data?.meta ?? meta);
  const state = summaryState({
    valid,
    auto,
    isFetched,
    isFetching,
    error,
    data,
  });

  const openSettings = (
    <button
      type="button"
      aria-label="Open settings"
      title="Open settings"
      onClick={onOpenSettings}
      className="swc:mt-2 swc:px-2.5 swc:py-1 swc:rounded-md swc:text-sm swc:font-medium swc:text-gray-700 swc:bg-white swc:border swc:border-gray-300 swc:cursor-pointer swc:hover:bg-gray-50 swc:hover:text-blue-600 swc:hover:border-blue-300 swc:focus-visible:outline-none swc:focus-visible:ring-2 swc:focus-visible:ring-blue-500"
    >
      Open settings
    </button>
  );

  const body = () => {
    switch (state.type) {
      case "no-provider":
        return (
          <div className="swc:flex swc:flex-col swc:items-start">
            <p className="swc:text-sm swc:text-gray-700">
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
          <div className="swc:flex swc:flex-col swc:items-start">
            <div
              role="alert"
              className="swc:w-full swc:rounded-md swc:bg-rose-50 swc:border swc:border-rose-200 swc:px-2.5 swc:py-2 swc:text-sm swc:text-rose-800"
            >
              {state.message}
            </div>
            {state.configError && openSettings}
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
          className="swc:mb-2 swc:text-xs swc:text-gray-500 swc:truncate"
        >
          {metaLine}
        </p>
      )}
      {body()}
    </div>
  );
};

export default Summary;
