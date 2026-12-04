import { openNewTab } from "../browser";
import {
  buildObsidianExport,
  ObsidianClip,
  ObsidianSettings,
} from "../obsidian";

export interface ObsidianExportResult {
  clipboardText?: string;
  openUrl: string;
}

const exportToObsidian = async (
  clip: ObsidianClip,
  options: ObsidianSettings,
): Promise<ObsidianExportResult> => {
  const plan = buildObsidianExport(clip, options);

  if (plan.useClipboard) {
    return {
      clipboardText: plan.content,
      openUrl: plan.uri,
    };
  }

  await openNewTab(plan.uri);
  return { openUrl: plan.uri };
};

export default {
  id: "obsidian",
  export: exportToObsidian,
};
