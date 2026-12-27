import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { installDemoBackend } from "./demo/backend";

installDemoBackend();

createRoot(document.getElementById("root")!).render(<App />);
