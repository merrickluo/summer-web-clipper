import { mountShadowRoot, ROOT_ID } from "./shadow_root";

type FakeElement = {
  tagName: string;
  id: string;
  textContent: string | null;
  children: FakeElement[];
  shadowRoot: FakeShadowRoot | null;
  appendChild: (child: FakeElement) => FakeElement;
  attachShadow: (init: ShadowRootInit) => FakeShadowRoot;
};

type FakeShadowRoot = {
  mode: ShadowRootMode;
  children: FakeElement[];
  appendChild: (child: FakeElement) => FakeElement;
};

const createFakeDocument = () => {
  const byId = new Map<string, FakeElement>();

  const createElement = (tagName: string): FakeElement => {
    const el: FakeElement = {
      tagName: tagName.toUpperCase(),
      id: "",
      textContent: null,
      children: [],
      shadowRoot: null,
      appendChild(child) {
        this.children.push(child);
        if (child.id) {
          byId.set(child.id, child);
        }
        return child;
      },
      attachShadow(init) {
        const sr: FakeShadowRoot = {
          mode: init.mode,
          children: [],
          appendChild(child) {
            this.children.push(child);
            return child;
          },
        };
        this.shadowRoot = sr;
        return sr;
      },
    };
    return el;
  };

  const body = createElement("body");
  const documentElement = createElement("html");

  return {
    body,
    documentElement,
    createElement,
    getElementById: (id: string) => byId.get(id) ?? null,
  } as unknown as Document & { body: FakeElement; documentElement: FakeElement };
};

describe("mountShadowRoot", () => {
  test("creates a host element with an open shadow root, style tag, and mount container", () => {
    const doc = createFakeDocument();
    const css = ":host { all: initial; }";

    const container = mountShadowRoot(doc, css) as unknown as FakeElement;

    const host = doc.getElementById(ROOT_ID) as unknown as FakeElement;
    expect(host).not.toBeNull();
    expect(doc.body.children).toContain(host);
    expect(host.shadowRoot).not.toBeNull();
    expect(host.shadowRoot!.mode).toBe("open");

    const [styleEl, mountEl] = host.shadowRoot!.children;
    expect(styleEl.tagName).toBe("STYLE");
    expect(styleEl.textContent).toBe(css);
    expect(mountEl).toBe(container);
    expect(mountEl.tagName).toBe("DIV");
  });

  test("falls back to documentElement when body is null", () => {
    const doc = createFakeDocument();
    Object.defineProperty(doc, "body", { value: null });

    mountShadowRoot(doc, "body {}");

    const host = doc.getElementById(ROOT_ID) as unknown as FakeElement;
    expect(doc.documentElement.children).toContain(host);
  });

  test("reuses an existing host and its shadow root without duplicating styles", () => {
    const doc = createFakeDocument();

    const first = mountShadowRoot(doc, ".a {}") as unknown as FakeElement;
    const second = mountShadowRoot(doc, ".b {}") as unknown as FakeElement;

    expect(second).toBe(first);
    const host = doc.getElementById(ROOT_ID) as unknown as FakeElement;
    expect(doc.body.children).toHaveLength(1);
    expect(host.shadowRoot!.children).toHaveLength(2);
  });
});
