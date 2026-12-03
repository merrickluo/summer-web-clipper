import { useCallback, useState } from "react";
import {
  AiOutlineExport,
  AiOutlineFileText,
  AiOutlineSetting,
} from "react-icons/ai";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import pkg from "../../../package.json";
import Icon from "@assets/icon";
import SettingWrapper from "./setting_wrapper";
import MenuItem from "@components/menu_item";
import GeneralSettings from "@components/settings/general_settings";
import ExportSettings from "@components/settings/export_settings";
import SummarySettings from "@components/settings/summary_settings";

const defaultQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});

const appVersion =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : pkg.version;

const settingPages = [
  {
    title: "General",
    description: "Configure default clipping and summary behavior.",
    Icon: AiOutlineSetting,
    Component: GeneralSettings,
  },
  {
    title: "Summary",
    description: "Choose an AI provider and configure model access.",
    Icon: AiOutlineFileText,
    Component: SummarySettings,
  },
  {
    title: "Export",
    description: "Configure how summaries and clips are exported.",
    Icon: AiOutlineExport,
    Component: ExportSettings,
  },
];

interface OptionsProps {
  queryClient?: QueryClient;
}

export const Options = ({
  queryClient = defaultQueryClient,
}: OptionsProps) => {
  const [selectedPage, setSelectedPage] = useState(settingPages[0]);

  const handleMenuClick = useCallback((title: string) => {
    const page = settingPages.find((p) => p.title === title);
    if (page) {
      setSelectedPage(page);
    }
  }, []);

  return (
    <div className="min-h-screen">
      <header className="bg-base-100 border-b border-base-300">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 select-none">
            <Icon className="w-8 h-8 shrink-0" />
            <div className="flex items-baseline gap-2 min-w-0">
              <span
                className="text-base font-semibold truncate"
                title={`${pkg.name} ${appVersion}`}
              >
                {pkg.name}
              </span>
              <span className="text-xs text-muted font-mono shrink-0">
                v{appVersion}
              </span>
            </div>
          </div>
          <span className="text-xs font-medium text-muted uppercase tracking-wider shrink-0">
            Options
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <nav
            role="tablist"
            aria-label="Settings sections"
            className="flex flex-row md:flex-col gap-1 w-full md:w-52 shrink-0 md:sticky md:top-8 overflow-x-auto pb-1 md:pb-0"
          >
            {settingPages.map(({ title, Icon: PageIcon }) => (
              <MenuItem
                key={title}
                title={title}
                icon={<PageIcon />}
                selected={selectedPage.title === title}
                onClick={handleMenuClick}
              />
            ))}
          </nav>

          <div className="flex-1 min-w-0 w-full max-w-2xl">
            <QueryClientProvider client={queryClient}>
              <SettingWrapper
                title={selectedPage.title}
                description={selectedPage.description}
                Content={selectedPage.Component}
              />
            </QueryClientProvider>
          </div>
        </div>
      </main>
    </div>
  );
};
