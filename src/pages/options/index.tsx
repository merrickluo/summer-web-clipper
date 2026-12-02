import { createRoot } from "react-dom/client";

import "./style.css";
import { Options } from "./options";

const root = createRoot(document.getElementById("root")!);
root.render(<Options />);
