export type ExportStatus =
  | { state: "idle" }
  | { state: "pending" }
  | { state: "success" }
  | { state: "error"; message: string };

interface ExportMutationState {
  isPending: boolean;
  isSuccess: boolean;
  error: Error | null;
}

export const exportStatus = ({
  isPending,
  isSuccess,
  error,
}: ExportMutationState): ExportStatus => {
  if (isPending) {
    return { state: "pending" };
  }

  if (error) {
    return { state: "error", message: error.message };
  }

  if (isSuccess) {
    return { state: "success" };
  }

  return { state: "idle" };
};
