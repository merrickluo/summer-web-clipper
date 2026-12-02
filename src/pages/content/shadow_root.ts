export const ROOT_ID = "swc-root";
const MOUNT_ID = "swc-mount";

export const mountShadowRoot = (doc: Document, css: string): HTMLElement => {
  let host = doc.getElementById(ROOT_ID);
  if (!host) {
    host = doc.createElement("div");
    host.id = ROOT_ID;
    (doc.body ?? doc.documentElement).appendChild(host);
  }

  const shadowRoot = host.shadowRoot ?? host.attachShadow({ mode: "open" });

  let mount = shadowRoot.children[1] as HTMLElement | undefined;
  if (!mount) {
    const style = doc.createElement("style");
    style.textContent = css;
    shadowRoot.appendChild(style);

    mount = doc.createElement("div");
    mount.id = MOUNT_ID;
    shadowRoot.appendChild(mount);
  }

  return mount;
};
