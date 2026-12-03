import JoplinSettings from "@components/settings/exporters/joplin";
import OrgModeSettings from "@components/settings/exporters/orgmode";
import { SiJoplin, SiOrg } from "react-icons/si";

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
];

export const findExporter = (exporterId: string) => {
  return availableExporters.find(({ id }) => id === exporterId);
};
