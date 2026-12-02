import { addMessageListener, ContentMessage } from "@lib/browser";
import { createRoot } from "react-dom/client";

import contentCss from "./style.css?inline";
import Root from "./root";
import { mountShadowRoot } from "./shadow_root";

const init = () => {
  if (window.contentInjected) {
    return;
  }
  window.contentInjected = true;

  addMessageListener((msg: ContentMessage, _, respond) => {
    switch (msg.action) {
      case "toggle_overlay":
        window.dispatchEvent(new CustomEvent("swc:toggle-overlay"));
        respond({ type: "success" });
        return true;
    }
  });

  const mount = mountShadowRoot(document, contentCss);
  createRoot(mount).render(<Root />);
};

init();
