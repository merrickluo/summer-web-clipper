import { useEffect, useState } from "react";
import {
  AiOutlineExport,
  AiOutlineFileText,
  AiOutlineSetting,
} from "react-icons/ai";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import pkg from "../../../package.json";
import Icon from "@assets/icon";
import { SaveStatus } from "./save_status";
import { SettingsSection } from "./settings_section";
import { SettingsProvider, useSettings } from "./settings_provider";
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

const settingSections = [
  {
    id: "general",
    title: "General",
    description: "Configure default clipping and summary behavior.",
    Icon: AiOutlineSetting,
    Component: GeneralSettings,
  },
  {
    id: "summary",
    title: "Summary",
    description: "Choose an AI provider and configure model access.",
    Icon: AiOutlineFileText,
    Component: SummarySettings,
  },
  {
    id: "export",
    title: "Export",
    description: "Configure how summaries and clips are exported.",
    Icon: AiOutlineExport,
    Component: ExportSettings,
  },
];

interface OptionsProps {
  queryClient?: QueryClient;
}

const useSectionInView = (enabled: boolean) => {
  const [active, setActive] = useState(settingSections[0].id);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const sectionIds = settingSections.map(({ id }) => id);

    const update = () => {
      const line = window.innerHeight * 0.25;
      let current = sectionIds[0];

      for (const id of sectionIds) {
        const node = document.getElementById(id);
        if (node && node.getBoundingClientRect().top <= line) {
          current = id;
        }
      }

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) {
        current = sectionIds[sectionIds.length - 1];
      }

      setActive(current);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [enabled]);

  return [active, setActive] as const;
};

const OptionsPage = () => {
  const { settings, dispatch, saving, saved, error } = useSettings();
  const [active, setActive] = useSectionInView(Boolean(settings));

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
          <SaveStatus saving={saving} saved={saved} error={error} />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <nav
            aria-label="Settings sections"
            className="flex flex-row md:flex-col gap-1 w-full md:w-52 shrink-0 md:sticky md:top-8 overflow-x-auto pb-1 md:pb-0"
          >
            {settingSections.map(({ id, title, Icon: SectionIcon }) => {
              const selected = active === id;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => setActive(id)}
                  className={`flex items-center gap-2.5 md:w-full px-3 py-2 rounded-lg text-sm whitespace-nowrap cursor-pointer select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                    selected
                      ? "bg-base-100 text-base-content font-semibold shadow-xs ring-1 ring-base-300"
                      : "text-base-content/70 font-medium hover:bg-base-200/80 hover:text-base-content"
                  }`}
                >
                  <span className="text-lg shrink-0" aria-hidden="true">
                    <SectionIcon />
                  </span>
                  <span className="truncate">{title}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex-1 min-w-0 w-full max-w-2xl flex flex-col gap-10">
            <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
            {settings ? (
              settingSections.map(
                ({ id, title, description, Component }) => (
                  <SettingsSection
                    key={id}
                    id={id}
                    title={title}
                    description={description}
                  >
                    <Component settings={settings} dispatch={dispatch} />
                  </SettingsSection>
                ),
              )
            ) : (
              <p className="text-sm text-muted">Loading Settings</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export const Options = ({
  queryClient = defaultQueryClient,
}: OptionsProps) => (
  <QueryClientProvider client={queryClient}>
    <SettingsProvider>
      <OptionsPage />
    </SettingsProvider>
  </QueryClientProvider>
);
