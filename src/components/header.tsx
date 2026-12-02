import { ReactNode } from "react";
import pkg from "../../package.json";

import Icon from "@assets/icon";

interface HeaderProps {
  subtitle?: string;
  actions?: ReactNode | ReactNode[];
  showVersion?: boolean;
}

const appVersion =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : pkg.version;

const Header = ({ subtitle, actions, showVersion = !actions }: HeaderProps) => {
  return (
    // Certain websites injects CSS for `header` tags, had to use a `div` instead.
    <div className="swc:bg-white swc:rounded-t-lg swc:flex swc:shrink-0 swc:items-center swc:border-b swc:border-gray-300 swc:py-2">
      <div className="swc:flex swc:ml-3 swc:items-center swc:w-full swc:min-w-0">
        <Icon className="swc:w-10 swc:h-10 swc:shrink-0" />
        <div className="swc:flex swc:flex-col swc:ml-2 swc:flex-1 swc:min-w-0 swc:select-none">
          <div className="swc:flex swc:items-center swc:min-w-0">
            <span
              className="swc:text-lg swc:truncate swc:min-w-0"
              title={`${pkg.name} ${appVersion}`}
            >
              {pkg.name}
            </span>
            {showVersion && (
              <span className="swc:text-xs swc:ml-2 swc:shrink-0">
                {appVersion}
              </span>
            )}
          </div>
          <span className="swc:text-sm swc:truncate">{subtitle}</span>
        </div>
        <div className="swc:flex swc:items-center swc:shrink-0 swc:ml-2 swc:mr-3">
          {actions}
        </div>
      </div>
    </div>
  );
};

export default Header;
