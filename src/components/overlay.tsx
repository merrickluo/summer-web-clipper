import { ReactElement } from "react";

import Panel from "./panel";

interface OverlayProps {
  children: ReactElement | ReactElement[];
}

const Overlay = ({ children }: OverlayProps) => {
  return (
    <div className="swc:fixed swc:z-999 swc:bottom-2 swc:right-2 swc:h-3/5 swc:w-1/3 swc:rounded-lg swc:border swc:border-gray-300 swc:bg-gray-50 swc:text-gray-900 swc:shadow-sm swc:overflow-hidden">
      <Panel>{children}</Panel>
    </div>
  );
};

export default Overlay;
