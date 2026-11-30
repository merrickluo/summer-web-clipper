import { useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AiOutlineClose, AiOutlineSetting } from "react-icons/ai";

import Header from "@components/header";
import IconButton from "@components/icon_button";
import Overlay from "@components/overlay";
import type { Doc } from "@lib/readbility";
import { createDocumentRefresher } from "@lib/overlay-refresh";
import { watchUrlChanges } from "@lib/url-watcher";
import Main from "./main";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});

const Root = () => {
  const [hidden, setHidden] = useState(false);
  const firstRender = useRef(true);
  const refreshDocument = useMemo(
    () =>
      createDocumentRefresher(
        queryClient,
        () => queryClient.getQueryData<Doc>(["doc"])?.url,
        () => window.location.href,
      ),
    [],
  );

  useEffect(() => {
    const toggleOverlay = () => setHidden((current) => !current);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHidden(true);
      }
    };

    window.addEventListener("swc:toggle-overlay", toggleOverlay);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("swc:toggle-overlay", toggleOverlay);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    if (hidden) {
      return;
    }

    void refreshDocument();
  }, [hidden, refreshDocument]);

  useEffect(() => {
    if (hidden) {
      return;
    }

    return watchUrlChanges({
      readUrl: () => window.location.href,
      onUrlChange: () => {
        void refreshDocument();
      },
    });
  }, [hidden, refreshDocument]);

  const closeOverlayAction = useMemo(
    () => (
      <IconButton label="Close summary panel" onClick={() => setHidden(true)}>
        <AiOutlineClose className="swc:w-5 swc:h-5" />
      </IconButton>
    ),
    [],
  );

  const settingsAction = useMemo(
    () => (
      <IconButton
        label="Open settings"
        onClick={() => {
          void chrome.runtime.openOptionsPage();
        }}
      >
        <AiOutlineSetting className="swc:w-5 swc:h-5" />
      </IconButton>
    ),
    [],
  );

  if (hidden) {
    return <></>;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Overlay>
        <Header
          actions={
            <>
              {settingsAction}
              {closeOverlayAction}
            </>
          }
          subtitle="Summary"
        />
        <Main />
      </Overlay>
    </QueryClientProvider>
  );
};

export default Root;
