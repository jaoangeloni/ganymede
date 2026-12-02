import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { WindowFrame } from "./features/shell/window/WindowFrame";
import { closeWindow } from "./lib/api";
import { openStore } from "./lib/store";
import "./styles/index.css";

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  void openStore().then(
    (opened) =>
      root.render(
        <StrictMode>
          <App opened={opened} />
        </StrictMode>,
      ),
    () =>
      root.render(
        <WindowFrame onClose={closeWindow}>
          <p role="alert" className="p-6">
            Couldn’t open the library. Restart Ganymede to try again.
          </p>
        </WindowFrame>,
      ),
  );
}
