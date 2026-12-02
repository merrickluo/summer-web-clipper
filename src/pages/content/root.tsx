import { useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AiOutlineClose, AiOutlineSetting, AiOutlineShrink } from "react-icons/ai";

import CollapsedBadge from "@components/collapsed_badge";
import Header from "@components/header";
import IconButton from "@components/icon_button";
import Overlay from "@components/overlay";
import { onLocalStorageChanged, sendMessage } from "@lib/browser";
import {
  clampOverlaySize,
  loadStoredOverlaySize,
  shouldAutoCollapse,
  storeOverlaySize,
  type OverlaySize,
} from "@lib/overlay-size";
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

const currentViewport = () => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

const Root = () => {
  const [hidden, setHidden] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [size, setSize] = useState<OverlaySize | null>(null);
  const lastExpandedSize = useRef<OverlaySize | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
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
    return onLocalStorageChanged(() => {
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
    });
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    if (hidden) {
      return;
    }

    void queryClient.invalidateQueries({ queryKey: ["settings"] });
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

  useEffect(() => {
    let disposed = false;
    void loadStoredOverlaySize(currentViewport()).then((stored) => {
      if (!disposed && stored) {
        if (!shouldAutoCollapse(stored)) {
          setSize(stored);
          lastExpandedSize.current = stored;
        }
      }
    });
    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    const element = overlayRef.current;
    if (!element) {
      return;
    }

    let first = true;
    let debounce: number | undefined;
    let pending: OverlaySize | null = null;

    const observer = new ResizeObserver(([entry]) => {
      if (first) {
        first = false;
        return;
      }

      const rect = entry.target.getBoundingClientRect();
      const next = clampOverlaySize(
        { width: rect.width, height: rect.height },
        currentViewport(),
      );

      if (shouldAutoCollapse(next)) {
        return;
      }

      if (
        pending &&
        pending.width === next.width &&
        pending.height === next.height
      ) {
        return;
      }

      pending = next;
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => {
        pending = null;
        void storeOverlaySize(next);
      }, 300);
    });

    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(debounce);
      if (pending) {
        void storeOverlaySize(pending);
      }
    };
  }, [hidden, collapsed]);

  const collapseAction = useMemo(
    () => (
      <IconButton label="Collapse panel" onClick={() => setCollapsed(true)}>
        <AiOutlineShrink className="w-5 h-5" />
      </IconButton>
    ),
    [],
  );

  const settingsAction = useMemo(
    () => (
      <IconButton
        label="Open settings"
        onClick={() => {
          void sendMessage({ action: "open_options" });
        }}
      >
        <AiOutlineSetting className="w-5 h-5" />
      </IconButton>
    ),
    [],
  );

  const closeOverlayAction = useMemo(
    () => (
      <IconButton label="Close summary panel" onClick={() => setHidden(true)}>
        <AiOutlineClose className="w-5 h-5" />
      </IconButton>
    ),
    [],
  );

  const handleSizeChange = (next: OverlaySize) => {
    if (!shouldAutoCollapse(next)) {
      lastExpandedSize.current = next;
    }
    setSize(next);
  };

  const persistOverlaySize = (next: OverlaySize) => {
    const clamped = clampOverlaySize(next, currentViewport());
    if (shouldAutoCollapse(clamped)) {
      setSize(lastExpandedSize.current);
      setCollapsed(true);
      return;
    }

    lastExpandedSize.current = clamped;
    void storeOverlaySize(clamped);
  };

  if (hidden) {
    return <></>;
  }

  if (collapsed) {
    return <CollapsedBadge onClick={() => setCollapsed(false)} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Overlay
        ref={overlayRef}
        size={size}
        onSizeChange={handleSizeChange}
        onSizeCommit={persistOverlaySize}
      >
        <Header
          actions={
            <>
              {collapseAction}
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
