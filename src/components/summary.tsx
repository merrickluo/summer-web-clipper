import { UseQueryResult } from "@tanstack/react-query";

import {
  formatSummaryMeta,
  type SummaryMeta,
  type SummaryResult,
} from "@lib/summarizers/meta";
import { summaryState } from "@lib/summary-state";
import IconButton from "@components/icon_button";

const Summary = ({
  summary,
  valid,
  auto,
  meta,
  onOpenSettings = () => chrome.runtime.openOptionsPage(),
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
    <IconButton
      label="Open settings"
      onClick={onOpenSettings}
      className="swc:mt-1 swc:-ml-1 swc:text-sm"
    >
      <span>Open settings</span>
    </IconButton>
  );

  const body = () => {
    switch (state.type) {
      case "no-provider":
        return (
          <>
            <p>No summary provider selected, please check the settings.</p>
            {openSettings}
          </>
        );
      case "auto-off":
        return (
          <p>Auto generation disabled, click refresh to generate summary.</p>
        );
      case "error":
        return (
          <>
            <p>{state.message}</p>
            {state.configError && openSettings}
          </>
        );
      case "summary":
        return <p className="swc:whitespace-pre-line">{state.text}</p>;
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
