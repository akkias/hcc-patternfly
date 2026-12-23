import type { CheckSection } from "./ComponentCheck";
import { Lbl } from "@shared/pf/Lbl";

export type LabelUse = { severity: React.ReactNode; tags: React.ReactNode };

const Status = () => (
  <>
    <Lbl tone="success">Done</Lbl>
    <Lbl tone="warning">In progress</Lbl>
    <Lbl tone="low">Not started</Lbl>
    <Lbl tone="info">New</Lbl>
  </>
);

export function labelSections({ severity, tags }: LabelUse): CheckSection[] {
  return [
    {
      id: "labels",
      title: "Labels",
      note: "Linear's label style in PatternFly colours (src/shared/labels.css): an outlined pill with plain text, where only the icon or dot carries colour. Each severity has its own icon shape, and the word is always there, so nothing depends on colour. Counters on the bell and in the sidebar are not labels and keep their look.",
      rows: [
        { label: "Severity", items: severity },
        { label: "Status", items: <Status /> },
        { label: "Tags", items: tags },
      ],
    },
  ];
}
