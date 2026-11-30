import { type ReactElement, type Ref } from "react";

import type { OverlaySize } from "@lib/overlay-size";

import Panel from "./panel";

interface OverlayProps {
  children: ReactElement | ReactElement[];
  size?: OverlaySize | null;
  ref?: Ref<HTMLDivElement>;
}

const Overlay = ({ children, size, ref }: OverlayProps) => {
  const style = size ? { width: size.width, height: size.height } : undefined;

  return (
    <div
      ref={ref}
      style={style}
      className="swc:fixed swc:z-999 swc:bottom-2 swc:right-2 swc:w-[clamp(20rem,33vw,30rem)] swc:h-[clamp(24rem,60vh,44rem)] swc:min-w-[20rem] swc:min-h-[24rem] swc:max-w-[min(30rem,calc(100vw-1rem))] swc:max-h-[min(44rem,calc(100vh-1rem))] swc:resize swc:rounded-lg swc:border swc:border-gray-300 swc:bg-gray-50 swc:text-gray-900 swc:shadow-sm swc:overflow-hidden"
    >
      <Panel>{children}</Panel>
    </div>
  );
};

export default Overlay;
