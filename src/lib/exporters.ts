import JoplinSettings from "@components/settings/exporters/joplin";
import ObsidianSettings from "@components/settings/exporters/obsidian";
import OrgModeSettings from "@components/settings/exporters/orgmode";
import { SiJoplin, SiObsidian, SiOrg } from "react-icons/si";

export const availableExporters = [
  {
    id: "orgmode",
    name: "Org Mode",
    SettingsComp: OrgModeSettings,
    Icon: SiOrg,
  },
  {
    id: "joplin",
    name: "Joplin",
    SettingsComp: JoplinSettings,
    Icon: SiJoplin,
  },
  {
    id: "obsidian",
    name: "Obsidian",
    SettingsComp: ObsidianSettings,
    Icon: SiObsidian,
  },
];

// Exporter ids come from `availableExporters` (the <select> options and the
// overlay buttons), so a miss is a programming error.
export const findExporter = (exporterId: string) => {
  const exporter = availableExporters.find(({ id }) => id === exporterId);

  if (!exporter) {
    throw new Error(`unknown exporter: ${exporterId}`);
  }

  return exporter;
};
