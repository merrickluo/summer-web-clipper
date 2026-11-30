const srgbToLinear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
};

export const relativeLuminance = (hex: string): number => {
  const value = hex.replace(/^#/, "");
  const channels = value.match(/.{2}/g)?.map((pair) => parseInt(pair, 16));

  if (!channels || channels.length !== 3) {
    throw new Error(`invalid hex color: ${hex}`);
  }

  const [r, g, b] = channels.map(srgbToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string): number => {
  const [lighter, darker] = [relativeLuminance(a), relativeLuminance(b)].sort(
    (x, y) => y - x,
  );
  return (lighter + 0.05) / (darker + 0.05);
};
