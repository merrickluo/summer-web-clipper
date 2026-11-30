import { ReactElement } from "react";

import Panel from "./panel";

interface OverlayProps {
  children: ReactElement | ReactElement[];
}

const Overlay = ({ children }: OverlayProps) => {
  return (
    <div className="swc:fixed swc:z-999 swc:bottom-2 swc:right-2 swc:w-[clamp(20rem,33vw,30rem)] swc:h-[clamp(24rem,60vh,44rem)] swc:max-w-[min(30rem,calc(100vw-1rem))] swc:max-h-[min(44rem,calc(100vh-1rem))] swc:rounded-lg swc:border swc:border-gray-300 swc:bg-gray-50 swc:text-gray-900 swc:shadow-sm swc:overflow-hidden">
      <Panel>{children}</Panel>
    </div>
  );
};

export default Overlay;
