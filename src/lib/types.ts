interface Window {
  contentInjected: boolean;
}

declare module "*.css?inline" {
  const css: string;
  export default css;
}
