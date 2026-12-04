import { sendMessage } from "./browser";
import { copyText } from "./clipboard";
import { Doc } from "./readbility";

export interface ExportParams {
  exporterId: string;
  doc: Doc;
  summary?: string;
}

interface ExportClientDeps {
  send?: typeof sendMessage;
  copy?: typeof copyText;
}

export const executeExport = async (
  { exporterId, doc, summary }: ExportParams,
  deps: ExportClientDeps = {},
) => {
  const send = deps.send ?? sendMessage;
  const copy = deps.copy ?? copyText;

  const result = await send({
    action: "export",
    payload: {
      exporterId,
      doc,
      summary,
    },
  });

  if (result && typeof result.clipboardText === "string") {
    try {
      await copy(result.clipboardText);
    } catch {
      throw new Error(
        "Failed to copy note to clipboard. Disable 'Use clipboard' in Obsidian settings to pass content in the URI instead.",
      );
    }

    if (typeof result.openUrl === "string") {
      await send({
        action: "open_url",
        payload: { url: result.openUrl },
      });
    }
  }

  return result;
};
