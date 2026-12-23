import type { CheckSection } from "./ComponentCheck";
import { ResizableSample } from "./Resizable";

export const resizable: CheckSection = {
  id: "resizable",
  title: "Resizable",
  note: "Panels you can resize by dragging the handle between them. With the keyboard, press Tab to reach a handle, then use the arrow keys, Home or End. Double-click a handle to put the sizes back.",
  rows: [{ label: "In use", items: <ResizableSample /> }],
};
