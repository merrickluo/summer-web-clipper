import { UseQueryResult } from "@tanstack/react-query";

import {
  formatSummaryMeta,
  type SummaryMeta,
  type SummaryResult,
} from "@lib/summarizers/meta";

const Summary = ({
  summary,
  valid,
  auto,
  meta,
}: {
  summary: UseQueryResult<SummaryResult>;
  valid: boolean;
  auto: boolean;
  meta?: SummaryMeta;
}) => {
  const { error, data, isFetching, isFetched } = summary;
  const metaLine = formatSummaryMeta(data?.meta ?? meta);

  const body = () => {
    if (!valid) {
      return <p>No summary provider selected, please check the settings.</p>;
    }

    if (!auto && !(isFetched || isFetching)) {
      return <p>Auto generation disabled, click refresh to generate summary.</p>;
    }

    if (error && (error as any)?.message) {
      return <p>{(error as any)?.message}</p>;
    }

    if (data) {
      return <p className="swc:whitespace-pre-line">{data.summary}</p>;
    }

    return <p>Generating summary, please be patient...</p>;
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
