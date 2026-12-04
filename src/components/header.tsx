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
    <div className="bg-white rounded-t-lg flex shrink-0 items-center border-b border-gray-300 py-2 dark:bg-gray-800 dark:border-gray-700">
      <div className="flex ml-3 items-center w-full min-w-0">
        <Icon className="w-10 h-10 shrink-0" />
        <div className="flex flex-col ml-2 flex-1 min-w-0 select-none">
          <div className="flex items-center min-w-0">
            <span
              className="text-lg truncate min-w-0"
              title={`${pkg.name} ${appVersion}`}
            >
              {pkg.name}
            </span>
            {showVersion && (
              <span className="text-xs ml-2 shrink-0">{appVersion}</span>
            )}
          </div>
          <span className="text-sm truncate">{subtitle}</span>
        </div>
        <div className="flex items-center shrink-0 ml-2 mr-3">{actions}</div>
      </div>
    </div>
  );
};

export default Header;
