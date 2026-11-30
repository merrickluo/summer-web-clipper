import type { QueryClient } from "@tanstack/react-query";

type QueryInvalidator = Pick<QueryClient, "invalidateQueries">;

const DOC_QUERY = { queryKey: ["doc"] };

export const shouldRefreshDocument = (
  parsedUrl: string | undefined,
  currentUrl: string,
): boolean => parsedUrl !== currentUrl;

export const refreshDocumentIfUrlChanged = async (
  queryClient: QueryInvalidator,
  parsedUrl: string | undefined,
  currentUrl: string,
): Promise<boolean> => {
  if (!shouldRefreshDocument(parsedUrl, currentUrl)) {
    return false;
  }

  await queryClient.invalidateQueries(DOC_QUERY);

  return true;
};

export type DocumentRefresher = () => Promise<boolean>;

export const createDocumentRefresher = (
  queryClient: QueryInvalidator,
  readParsedUrl: () => string | undefined,
  readCurrentUrl: () => string,
): DocumentRefresher => {
  let inFlight = false;

  return async () => {
    if (inFlight) {
      return false;
    }

    inFlight = true;
    try {
      return await refreshDocumentIfUrlChanged(
        queryClient,
        readParsedUrl(),
        readCurrentUrl(),
      );
    } finally {
      inFlight = false;
    }
  };
};
