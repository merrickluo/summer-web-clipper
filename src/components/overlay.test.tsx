import { renderToStaticMarkup } from "react-dom/server";

import Overlay from "./overlay";

describe("Overlay sizing", () => {
  test("uses a responsive default clamp with a viewport cap", () => {
    const html = renderToStaticMarkup(
      <Overlay>
        <div>content</div>
      </Overlay>,
    );

    expect(html).toContain("swc:w-[clamp(20rem,33vw,30rem)]");
    expect(html).toContain("swc:h-[clamp(24rem,60vh,44rem)]");
    expect(html).toContain("swc:max-w-[calc(100vw-1rem)]");
    expect(html).toContain("swc:max-h-[calc(100vh-1rem)]");
  });

  test("no longer uses the fixed fraction sizes", () => {
    const html = renderToStaticMarkup(
      <Overlay>
        <div>content</div>
      </Overlay>,
    );

    expect(html).not.toContain("swc:w-1/3");
    expect(html).not.toContain("swc:h-3/5");
  });

  test("does not restrict user resizing with fixed min/max bounds", () => {
    const html = renderToStaticMarkup(
      <Overlay>
        <div>content</div>
      </Overlay>,
    );

    expect(html).not.toContain("swc:resize");
    expect(html).not.toContain("swc:min-w-[20rem]");
    expect(html).not.toContain("swc:min-h-[24rem]");
  });

  test("exposes a top-left resize grip with an accessible name", () => {
    const html = renderToStaticMarkup(
      <Overlay>
        <div>content</div>
      </Overlay>,
    );

    expect(html).toContain('aria-label="Resize panel"');
    expect(html).toContain('title="Resize panel"');
    expect(html).toContain("swc:cursor-nwse-resize");
  });

  test("applies a stored size as inline dimensions without important clamp classes blocking it", () => {
    const html = renderToStaticMarkup(
      <Overlay size={{ width: 400, height: 500 }}>
        <div>content</div>
      </Overlay>,
    );

    expect(html).toContain('style="width:400px;height:500px"');
    expect(html).not.toContain("swc:w-[clamp(20rem,33vw,30rem)]");
    expect(html).not.toContain("swc:h-[clamp(24rem,60vh,44rem)]");
  });
});
