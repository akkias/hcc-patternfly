import type { CheckSection } from "./ComponentCheck";
import css from "./ComponentCheck.module.css";
import { ButtonExtras, ButtonSizes, ButtonStates, IconButtonSizes } from "./console/ButtonMatrix";

const VARIANTS = ["default", "secondary", "outline", "ghost", "destructive", "link"] as const;
const NAME = { default: "Primary", secondary: "Secondary", outline: "Outline", ghost: "Ghost", destructive: "Delete", link: "Link" } as const;

type Variant = (typeof VARIANTS)[number];
type Size = "xs" | "sm" | "md" | "default" | "lg" | "icon-xs" | "icon-sm" | "icon-md" | "icon" | "icon-lg";
type ButtonLike = React.ComponentType<React.ComponentProps<"button"> & { variant?: Variant; size?: Size }>;
type IconLike = React.ComponentType<{ className?: string }>;

export function buttonsSection({ Button, Spinner, icons: { Plus, Download, Settings, Trash, ArrowRight, MoreHoriz } }: {
  Button: ButtonLike;
  Spinner: IconLike;
  icons: { Plus: IconLike; Download: IconLike; Settings: IconLike; Trash: IconLike; ArrowRight: IconLike; MoreHoriz: IconLike };
}): CheckSection {
  return {
    id: "buttons",
    title: "Buttons",
    note: "Six variants (the destructive one reads Delete), five sizes (extra small and small 28px, medium 32px, default 36px, large 40px), the same as icon-only buttons, then every state: hover, focus, pressed, disabled and loading. The two grids hold hover, focus and pressed on so they can be compared; the rows under them are live.",
    rows: [
      { label: "Every variant in every size", items: <ButtonSizes /> },
      { label: "Icon-only, every size", items: <IconButtonSizes /> },
      { label: "Every variant in every state", items: <ButtonStates /> },
      { label: "PatternFly's other kinds", items: <ButtonExtras /> },
      { label: "Variants", items: VARIANTS.map((v) => <Button key={v} variant={v}>{NAME[v]}</Button>) },
      { label: "Sizes", items: (<><Button size="xs">Extra small</Button><Button size="sm">Small</Button><Button size="md">Medium</Button><Button>Default</Button><Button size="lg">Large</Button></>) },
      { label: "Sizes, outline", items: (<><Button variant="outline" size="xs">Extra small</Button><Button variant="outline" size="sm">Small</Button><Button variant="outline" size="md">Medium</Button><Button variant="outline">Default</Button><Button variant="outline" size="lg">Large</Button></>) },
      { label: "Icon at the start", items: (<><Button><Plus data-icon="inline-start" />Add system</Button><Button variant="secondary"><Download data-icon="inline-start" />Export</Button><Button variant="outline"><Settings data-icon="inline-start" />Settings</Button><Button variant="destructive"><Trash data-icon="inline-start" />Delete</Button></>) },
      { label: "Icon at the end", items: (<><Button>Continue<ArrowRight data-icon="inline-end" /></Button><Button variant="outline">Open inbox<ArrowRight data-icon="inline-end" /></Button><Button variant="link">View all<ArrowRight data-icon="inline-end" /></Button></>) },
      { label: "Icon only", items: (<><Button variant="outline" size="icon-xs" aria-label="More actions"><MoreHoriz /></Button><Button variant="outline" size="icon-sm" aria-label="More actions"><MoreHoriz /></Button><Button variant="outline" size="icon-md" aria-label="More actions"><MoreHoriz /></Button><Button variant="outline" size="icon" aria-label="More actions"><MoreHoriz /></Button><Button variant="outline" size="icon-lg" aria-label="More actions"><MoreHoriz /></Button><Button size="icon" aria-label="Add"><Plus /></Button><Button variant="ghost" size="icon" aria-label="Settings"><Settings /></Button><Button variant="destructive" size="icon" aria-label="Delete"><Trash /></Button></>) },
      { label: "Loading", items: (<><Button disabled><Spinner data-icon="inline-start" />Saving</Button><Button variant="outline" disabled><Spinner data-icon="inline-start" />Loading</Button></>) },
      { label: "Disabled", items: VARIANTS.map((v) => <Button key={v} variant={v} disabled>{NAME[v]}</Button>) },
      {
        label: "Focus",
        items: (
          <>
            {VARIANTS.map((v) => <Button key={v} variant={v}>{NAME[v]}</Button>)}
            <span className={css.note}>Press Tab to move onto these: the focus ring shows for keyboard focus, not for a click.</span>
          </>
        ),
      },
    ],
  };
}
