import { addMessageListener, ContentMessage } from "@lib/browser";
import { createRoot } from "react-dom/client";

import "./style.css";
import Root from "./root";

const rootId = "swc-root";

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

  let contentRoot = document.getElementById(rootId);
  if (!contentRoot) {
    contentRoot = document.createElement("div");
    contentRoot.id = rootId;
    (document.body ?? document.documentElement).appendChild(contentRoot);
  }

  createRoot(contentRoot).render(<Root />);
};

init();
