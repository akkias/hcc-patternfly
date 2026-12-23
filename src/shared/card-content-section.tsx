import type { CheckSection } from "./ComponentCheck";
import { CardContentSample } from "./CardContent";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const cardContent = (shell?: string): CheckSection => ({
  id: "card-content",
  title: "Lists and grids",
  note: "Grids, lists and facts inside a card. Turn the toolbar, column headers, checkboxes and second line on or off, and look at the loading, no match and empty states. Rows can be hovered, selected, sorted and filtered.",
  rows: [{ label: "In use", items: <CardContentSample /> }],
});
