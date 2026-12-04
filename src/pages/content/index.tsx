import { addMessageListener, ContentMessage } from "@lib/browser";
import { createRoot } from "react-dom/client";

import contentCss from "./style.css?inline";
import Root from "./root";
import { mountShadowRoot } from "./shadow_root";
import { claimContentInjection, dispatchToggleOverlay } from "./window";

const init = () => {
  if (!claimContentInjection()) {
    return;
  }

  addMessageListener((msg: ContentMessage, _, respond) => {
    switch (msg.action) {
      case "toggle_overlay":
        dispatchToggleOverlay();
        respond({ type: "success" });
        return true;
    }
  });

  const mount = mountShadowRoot(document, contentCss);
  createRoot(mount).render(<Root />);
};

init();
