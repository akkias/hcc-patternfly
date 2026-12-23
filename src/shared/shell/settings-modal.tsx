"use client";

import { createRef, useEffect, useMemo, useState, type KeyboardEvent } from "react";
import {
  Button, Card, CardBody, CardHeader, CardTitle, DescriptionList, DescriptionListDescription, DescriptionListGroup, DescriptionListTerm,
  Divider, Flex, Form, FormGroup, FormHelperText, FormSelect, FormSelectOption, Grid, GridItem, HelperText, HelperTextItem, Modal, ModalBody,
  Sidebar, SidebarContent, SidebarPanel, Tab, TabContent, Tabs, TabTitleIcon, TabTitleText, Title, ToggleGroup, ToggleGroupItem,
} from "@patternfly/react-core";
import { toast } from "@a/data/os-store";
import { APPEARANCE, readAppearance, setAppearance, type AppearanceKey, type AppearanceState } from "@shared/appearance";
import { useIconSetting } from "@shared/icon-set";
import { DEFAULT_ICON_SET, ICON_SETS, type IconSetId } from "@shared/icon-sets";
import { KEYS } from "@shared/shortcuts";
import { Keys, keysOf } from "@shared/console/ConsoleChrome";
import { CheckIcon, HomeIcon, KeyboardIcon, LayerGroupIcon, PaletteIcon, UndoIcon, UserIcon } from "@shared/pf/pf-icons";
import { DEFAULT_HOME, HOMES, setHomePref, useHomePref } from "./home-pref";
import { ORG } from "./model";
import { shellShortcutGroups, useShellLayout } from "./keys-shortcuts";
import { SettingsThumb, type ThumbKind } from "./settings-thumbs";

export const SETTINGS_SECTIONS = [
  { id: "appearance", label: "Appearance", Icon: PaletteIcon, blurb: "Layout, density, theme and glass.", saves: true },
  { id: "home", label: "Home page", Icon: HomeIcon, blurb: "The page the console opens on.", saves: true },
  { id: "profile", label: "Profile", Icon: UserIcon, blurb: "Who you are signed in as.", saves: false },
  { id: "shortcuts", label: "Shortcuts", Icon: KeyboardIcon, blurb: "Move around without the mouse.", saves: false },

  { id: "demo", label: "Demo", Icon: LayerGroupIcon, blurb: "Tools for reviewing this prototype. They are not part of the product.", saves: true },
] as const;
export type SettingsSectionId = (typeof SETTINGS_SECTIONS)[number]["id"];

const tabId = (s: SettingsSectionId) => `pf-tab-${s}-hcc-settings`;

const HINTS: Partial<Record<AppearanceKey, Record<string, string>>> = {
  density: { comfortable: "Roomier rows and controls.", compact: "More rows on screen." },
  theme: { light: "Bright surfaces, dark text.", dark: "Easier on the eyes at night.", system: "Follows your device." },
  glass: { off: "Solid surfaces.", sky: "A cool blue wash behind frosted panels.", sand: "A warm wash behind frosted panels.", patternfly: "PatternFly's own glass theme." },
};
const CARDS: { key: AppearanceKey; label: string; kind: ThumbKind; help?: string }[] = [
  { key: "shell", label: "Layout", kind: "shell" },
  { key: "density", label: "Density", kind: "density" },
  { key: "theme", label: "Theme", kind: "theme" },
  { key: "glass", label: "Glass", kind: "glass", help: "Fills the page frame, cards and masthead with a tint. Shapes and spacing stay the same." },
];

const RESETS = (Object.keys(APPEARANCE) as AppearanceKey[]).filter((k) => k !== "shell");

type Option = { id: string; name: string; line?: string };
const optionsOf = (key: AppearanceKey) => APPEARANCE[key].options as readonly Option[];

export type SettingsModalProps = {
  open: boolean;
  onClose: () => void;

  section?: SettingsSectionId;

  onAllShortcuts: () => void;
};

export function SettingsModal({ open, onClose, section: initial = "appearance", onAllShortcuts }: SettingsModalProps) {
  const [section, setSection] = useState<SettingsSectionId>(initial);

  const [listOpen, setListOpen] = useState(false);
  const [state, setState] = useState<AppearanceState | null>(null);
  const icons = useIconSetting();
  const home = useHomePref();
  const layout = useShellLayout();
  const refs = useMemo(() => Object.fromEntries(SETTINGS_SECTIONS.map((s) => [s.id, createRef<HTMLElement>()])) as Record<SettingsSectionId, React.RefObject<HTMLElement>>, []);

  useEffect(() => {
    if (!open) return;
    setSection(initial);
    const read = () => setState(readAppearance());
    read();
    window.addEventListener("hcc-appearance", read);
    return () => window.removeEventListener("hcc-appearance", read);
  }, [open, initial]);

  const pick = <K extends AppearanceKey>(key: K, value: AppearanceState[K]) => {
    setAppearance(key, value);
    setState((s) => (s ? { ...s, [key]: value } : s));
  };

  const isDefault = !!state && RESETS.every((k) => state[k] === APPEARANCE[k].fallback) && icons.set === DEFAULT_ICON_SET;
  const resetAll = () => {
    if (!state) return;
    const before = { ...state };
    const prevIcons = icons.set;
    for (const k of RESETS) if (state[k] !== APPEARANCE[k].fallback) setAppearance(k, APPEARANCE[k].fallback as AppearanceState[typeof k]);
    icons.change(DEFAULT_ICON_SET);
    setState(readAppearance());
    toast({
      title: "Settings reset to defaults",
      body: "Theme, density, glass, material, text weight and icons.",
      action: { label: "Undo", run: () => { for (const k of RESETS) setAppearance(k, before[k] as AppearanceState[typeof k]); icons.change(prevIcons); } },
    });
  };

  const onTabsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key) || (e.target as HTMLElement).getAttribute("role") !== "tab") return;
    e.preventDefault();
    const i = SETTINGS_SECTIONS.findIndex((s) => s.id === section);
    const n = SETTINGS_SECTIONS[(i + (e.key === "ArrowDown" ? 1 : SETTINGS_SECTIONS.length - 1)) % SETTINGS_SECTIONS.length];
    setSection(n.id);
    requestAnimationFrame(() => document.getElementById(tabId(n.id))?.focus());
  };

  const current = SETTINGS_SECTIONS.find((s) => s.id === section) ?? SETTINGS_SECTIONS[0];

  return (
    <Modal isOpen={open} onClose={onClose} variant="medium" className="pfk-modal hcc-settings" elementToFocus={`#${tabId(initial)}`}
      aria-labelledby="hcc-settings-name hcc-settings-title" aria-describedby="hcc-settings-desc">
      <ModalBody>
        <Sidebar hasBorder className="hcc-settings-frame">
          <SidebarPanel backgroundVariant="secondary" hasPadding className="hcc-settings-side">
            <Title headingLevel="h2" size="md" id="hcc-settings-name" className="hcc-settings-name pf-v6-u-font-size-sm pf-v6-u-font-weight-bold pf-v6-u-p-sm">Settings</Title>
            <div onKeyDown={onTabsKey}>
              <Tabs isVertical activeKey={section} onSelect={(_e, k) => { setSection(k as SettingsSectionId); setListOpen(false); }} aria-label="Settings sections"
                isExpanded={listOpen} onToggle={(_e, o) => setListOpen(o)} toggleAriaLabel="Settings sections"
                expandable={{ default: "expandable", md: "nonExpandable" }} toggleText={current.label} className="hcc-settings-tabs">
                {SETTINGS_SECTIONS.map((s) => (
                  <Tab key={s.id} eventKey={s.id} id="hcc-settings" className={s.id === "demo" ? "hcc-settings-tab-prototype" : undefined} tabContentId={`hcc-settings-panel-${s.id}`} tabContentRef={refs[s.id]}
                    title={<><TabTitleIcon><s.Icon /></TabTitleIcon><TabTitleText>{s.label}</TabTitleText></>} />
                ))}
              </Tabs>
            </div>
            <div className="hcc-settings-side-foot">
              <Button variant="link" size="sm" isInline icon={<UndoIcon />} isDisabled={isDefault} onClick={resetAll} className="pf-v6-u-px-sm">Reset to defaults</Button>
            </div>
          </SidebarPanel>

          <SidebarContent hasNoBackground className="hcc-settings-main">
            <div className="pf-v6-u-pl-lg pf-v6-u-pr-3xl pf-v6-u-py-md">
              <Title headingLevel="h3" size="md" id="hcc-settings-title" className="pf-v6-u-font-weight-bold">{current.label}</Title>
              <p id="hcc-settings-desc" className="pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">
                {current.blurb}{current.saves ? " Changes apply right away and are saved in this browser." : ""}
              </p>
            </div>
            <Divider />
            <div className="hcc-settings-body pf-v6-u-px-lg">
              {SETTINGS_SECTIONS.map((s) => (
                <TabContent key={s.id} eventKey={s.id} id={`hcc-settings-panel-${s.id}`} ref={refs[s.id]} aria-labelledby={tabId(s.id)} hidden={s.id !== section}>
                  {state && s.id === "appearance" && (
                    <Form onSubmit={(e) => e.preventDefault()}>
                      {CARDS.map((c) => <Choice key={c.key} setting={c.key} label={c.label} kind={c.kind} help={c.help} value={state[c.key]} onPick={(v) => pick(c.key, v as AppearanceState[typeof c.key])} />)}
                    </Form>
                  )}
                  {s.id === "home" && <Choice setting="home" label="Home page" kind="home" value={home} onPick={(v) => setHomePref(v as typeof home)} opts={HOMES} def={DEFAULT_HOME} />}
                  {s.id === "profile" && (
                    <DescriptionList isHorizontal isCompact className="hcc-settings-facts">
                      {([["Name", ORG.user.name], ["Username", ORG.user.username], ["Email", ORG.user.email], ["Role", ORG.user.role], ["Organization ID", ORG.orgId]] as const).map(([k, v]) => (
                        <DescriptionListGroup key={k}><DescriptionListTerm>{k}</DescriptionListTerm><DescriptionListDescription>{v}</DescriptionListDescription></DescriptionListGroup>
                      ))}
                    </DescriptionList>
                  )}
                  {s.id === "shortcuts" && (
                    <Flex direction={{ default: "column" }} spaceItems={{ default: "spaceItemsMd" }}>
                      <DescriptionList isHorizontal isCompact className="hcc-shortcuts hcc-settings-keys">
                        {shellShortcutGroups(layout).slice(0, 2).flatMap(([, rows]) => rows).map(([what, keys]) => (
                          <DescriptionListGroup key={what}><DescriptionListTerm>{what}</DescriptionListTerm><DescriptionListDescription><Keys keys={keysOf(keys)} /></DescriptionListDescription></DescriptionListGroup>
                        ))}
                      </DescriptionList>
                      <div>
                        <Button variant="secondary" icon={<KeyboardIcon />} onClick={onAllShortcuts}>
                          All shortcuts <Keys keys={keysOf(KEYS.shortcuts)} />
                        </Button>
                      </div>
                    </Flex>
                  )}
                  {state && s.id === "demo" && <Demo state={state} pick={pick} icons={icons} />}
                </TabContent>
              ))}
            </div>
          </SidebarContent>
        </Sidebar>
      </ModalBody>
    </Modal>
  );
}

function Choice({ setting: k, label, kind, help, value, onPick, opts: given, def: givenDef }: { setting: AppearanceKey | "home"; label: string; kind: ThumbKind; help?: string; value: string; onPick: (v: string) => void; opts?: readonly Option[]; def?: string }) {
  const opts = given ?? optionsOf(k as AppearanceKey);
  const fid = `hcc-set-${k}`;
  const def = givenDef ?? APPEARANCE[k as AppearanceKey].fallback;

  const md = opts.length === 4 ? 6 : 4;
  return (
    <FormGroup role="radiogroup" label={label} fieldId={fid} isStack>
      {help && <p id={`${fid}-help`} className="pf-v6-u-font-size-xs pf-v6-u-text-color-subtle">{help}</p>}
      <Grid hasGutter>
        {opts.map((o) => {
          const on = o.id === value;
          const id = `${fid}-${o.id}`;
          const hint = o.line ?? (k === "home" ? undefined : HINTS[k]?.[o.id]);
          return (
            <GridItem key={o.id} span={12} sm={6} md={md}>
              <Card id={id} isSelectable isSelected={on} isCompact isFullHeight className="hcc-settings-card">
                <CardHeader selectableActions={{
                  selectableActionId: `${id}-input`, selectableActionAriaLabelledby: `${id}-name`, name: fid, variant: "single", isHidden: true,
                  onChange: () => onPick(o.id), selectableActionProps: hint ? { "aria-describedby": `${id}-hint` } : undefined,
                }}>
                  <SettingsThumb kind={kind} value={o.id} />
                </CardHeader>
                <CardTitle>
                  <Flex spaceItems={{ default: "spaceItemsSm" }} alignItems={{ default: "alignItemsCenter" }} flexWrap={{ default: "nowrap" }}>
                    <span id={`${id}-name`}>{o.name}</span>
                    {on && <CheckIcon />}
                    {o.id === def && <span className="pf-v6-u-ml-auto pf-v6-u-font-size-xs pf-v6-u-font-weight-normal pf-v6-u-text-color-subtle">Default</span>}
                  </Flex>
                </CardTitle>
                {hint && <CardBody id={`${id}-hint`} className={`${kind === "shell" ? "pf-v6-u-font-size-sm" : "pf-v6-u-font-size-xs"} pf-v6-u-text-color-subtle`}>{hint}</CardBody>}
              </Card>
            </GridItem>
          );
        })}
      </Grid>
    </FormGroup>
  );
}

function Demo({ state, pick, icons }: { state: AppearanceState; pick: <K extends AppearanceKey>(key: K, value: AppearanceState[K]) => void; icons: { set: IconSetId; change: (id: IconSetId) => void } }) {
  const help = (id: string, text: string) => <FormHelperText><HelperText><HelperTextItem id={id}>{text}</HelperTextItem></HelperText></FormHelperText>;
  return (
    <Form onSubmit={(e) => e.preventDefault()}>
      <FormGroup role="group" label="Material" fieldId="hcc-set-material">
        <ToggleGroup isCompact className="pfk-seg" aria-labelledby="hcc-set-material-legend" aria-describedby="hcc-set-material-help">
          {optionsOf("material").map((o) => (
            <ToggleGroupItem key={o.id} text={o.name} buttonId={`hcc-set-material-${o.id}`} isSelected={state.material === o.id} onChange={() => pick("material", o.id as AppearanceState["material"])} />
          ))}
        </ToggleGroup>
        {help("hcc-set-material-help", "How menus, popovers, drawers and sticky bars are filled. Frosted with color also lets you pick the background behind them.")}
      </FormGroup>
      {state.material === "colour" && (
        <FormGroup label="Background" fieldId="hcc-set-backdrop">
          <FormSelect id="hcc-set-backdrop" value={state.backdrop} onChange={(_e, v) => pick("backdrop", v as AppearanceState["backdrop"])}>
            {optionsOf("backdrop").map((o) => <FormSelectOption key={o.id} value={o.id} label={o.name} />)}
          </FormSelect>
        </FormGroup>
      )}
      <FormGroup label="Text weight" fieldId="hcc-set-weight">
        <FormSelect id="hcc-set-weight" value={state.weight} onChange={(_e, v) => pick("weight", v as AppearanceState["weight"])} aria-describedby="hcc-set-weight-help">
          {optionsOf("weight").map((o) => <FormSelectOption key={o.id} value={o.id} label={o.id === APPEARANCE.weight.fallback ? `${o.name} (default)` : o.name} />)}
        </FormSelect>
        {help("hcc-set-weight-help", "Regular text only; headings and buttons keep their own weights.")}
      </FormGroup>
      <FormGroup label="Icon style" fieldId="hcc-set-icons">
        <FormSelect id="hcc-set-icons" value={icons.set} onChange={(_e, v) => icons.change(v as IconSetId)} aria-describedby="hcc-set-icons-help">
          {ICON_SETS.map((s) => <FormSelectOption key={s.id} value={s.id} label={s.id === DEFAULT_ICON_SET ? `${s.name} (default)` : s.name} />)}
        </FormSelect>
        {help("hcc-set-icons-help", "Redraws every icon in the console with another icon set, to compare them.")}
      </FormGroup>
      <FormGroup label="More to review" fieldId="hcc-set-more" role="group">
        <p className="pf-v6-u-text-color-subtle">
          <Button variant="link" isInline component="a" href="/production/components">Component check page</Button>: the console&apos;s components in one place, on PatternFly.
        </p>
      </FormGroup>
    </Form>
  );
}
