import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { installDemoBackend } from "./demo/backend";

installDemoBackend();

createRoot(document.getElementById("root")!).render(<App />);

// iPhone can leave the page pushed up after the keyboard closes; put it back.
window.addEventListener("focusout", () => {
  setTimeout(() => {
    if (!document.activeElement?.matches("input, textarea, select")) window.scrollTo(0, 0);
  }, 50);
});
