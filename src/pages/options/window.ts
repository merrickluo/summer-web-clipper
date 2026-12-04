export interface ViewportMetrics {
  height: number;
  scrollY: number;
}

export const viewportMetrics = (): ViewportMetrics => ({
  height: window.innerHeight,
  scrollY: window.scrollY,
});

export const onScrollOrResize = (handler: () => void): (() => void) => {
  window.addEventListener("scroll", handler, { passive: true });
  window.addEventListener("resize", handler);
  return () => {
    window.removeEventListener("scroll", handler);
    window.removeEventListener("resize", handler);
  };
};
