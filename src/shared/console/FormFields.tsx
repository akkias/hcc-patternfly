"use client";

import { useState } from "react";
import {
  Checkbox,
  Form,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Button,
  MenuToggle,
  Radio,
  Select,
  SelectList,
  SelectOption,
  Switch,
  TextArea,
  TextInput,
  TextInputGroup,
  TextInputGroupMain,
  TextInputGroupUtilities,
} from "@patternfly/react-core";
import { SearchIcon, TimesIcon } from "@patternfly/react-icons";
import type { CheckSection } from "@shared/ComponentCheck";

function Field({ label, helper, error, children, id, required }: { label: string; helper?: string; error?: string; children: React.ReactNode; id: string; required?: boolean }) {
  return (
    <FormGroup label={label} fieldId={id} isRequired={required} className="pfk-field">
      {children}
      {(helper || error) && (
        <FormHelperText>
          <HelperText>
            <HelperTextItem variant={error ? "error" : "default"}>{error ?? helper}</HelperTextItem>
          </HelperText>
        </FormHelperText>
      )}
    </FormGroup>
  );
}

function TextInputs() {
  const [name, setName] = useState("");
  const [host, setHost] = useState("rhel-prod-01 rhel-prod-01");
  return (
    <Form className="pfk-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="ff-name" label="Display name" helper="Shown to everyone in the organization.">
        <TextInput id="ff-name" value={name} onChange={(_e, v) => setName(v)} placeholder="Priya Raman" />
      </Field>
      <Field id="ff-host" label="Host name" required error="Host names can't contain spaces.">
        <TextInput id="ff-host" value={host} onChange={(_e, v) => setHost(v)} validated="error" isRequired />
      </Field>
      <Field id="ff-org" label="Organization ID">
        <TextInput id="ff-org" value="11009103" isDisabled />
      </Field>
      <Field id="ff-ro" label="Account number">
        <TextInput id="ff-ro" value="540155" readOnlyVariant="default" />
      </Field>
    </Form>
  );
}

function TextAreas() {
  const [v, setV] = useState("");
  return (
    <Form className="pfk-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="ff-note" label="Reason for the change" helper="Kept with the remediation record.">
        <TextArea id="ff-note" value={v} onChange={(_e, x) => setV(x)} placeholder="Patch window agreed with the platform team" autoResize resizeOrientation="vertical" />
      </Field>
      <Field id="ff-note-off" label="Notes">
        <TextArea id="ff-note-off" value="Read only while the freeze is on." isDisabled />
      </Field>
    </Form>
  );
}

const REGIONS = ["us-east-1", "eu-west-1", "ap-south-1"];
function SelectField({ disabled }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string | undefined>(undefined);
  return (
    <Select
      isOpen={open}
      selected={value}
      onSelect={(_e, v) => { setValue(String(v)); setOpen(false); }}
      onOpenChange={setOpen}
      toggle={(ref) => (
        <MenuToggle ref={ref} onClick={() => setOpen(!open)} isExpanded={open} isDisabled={disabled} className="pfk-select" isFullWidth>
          {value ?? <span className="pfk-placeholder">Choose a region</span>}
        </MenuToggle>
      )}
      popperProps={{ minWidth: "trigger" }}
    >
      <SelectList>
        {REGIONS.map((r) => <SelectOption key={r} value={r}>{r}</SelectOption>)}
      </SelectList>
    </Select>
  );
}

function Selects() {
  return (
    <Form className="pfk-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="ff-region" label="Region"><SelectField /></Field>
      <Field id="ff-region-off" label="Region (locked)"><SelectField disabled /></Field>
    </Form>
  );
}

function Checks() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <div className="pfk-choice-stack">
      <Checkbox id="ff-c1" label="Email me when a run fails" isChecked={a} onChange={(_e, v) => setA(v)} />
      <Checkbox id="ff-c2" label="Include stage workspaces" description="Stage results are hidden by default." isChecked={b} onChange={(_e, v) => setB(v)} />
      <Checkbox id="ff-c3" label="Partly selected" isChecked={null} onChange={() => {}} />
      <Checkbox id="ff-c4" label="Not available on this plan" isDisabled />
    </div>
  );
}

function Radios() {
  const [v, setV] = useState("daily");
  return (
    <div className="pfk-choice-stack" role="radiogroup" aria-label="Digest frequency">
      {[["daily", "Daily"], ["weekly", "Weekly"], ["never", "Never"]].map(([k, l]) => (
        <Radio key={k} id={`ff-r-${k}`} name="ff-freq" label={l} isChecked={v === k} onChange={() => setV(k)} />
      ))}
      <Radio id="ff-r-off" name="ff-freq-off" label="Hourly (admins only)" isDisabled />
    </div>
  );
}

function Switches() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  return (
    <div className="pfk-choice-stack">
      <Switch id="ff-s1" label="Automatic remediation" isChecked={a} onChange={(_e, v) => setA(v)} />
      <Switch id="ff-s2" label="Compact density" isChecked={b} onChange={(_e, v) => setB(v)} />
      <Switch id="ff-s3" label="Locked by your administrator" isChecked isDisabled />
    </div>
  );
}

function InputGroups() {
  const [q, setQ] = useState("");
  const [days, setDays] = useState("30");
  return (
    <Form className="pfk-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="ff-ig1" label="Filter systems">
        <TextInputGroup className="pfk-input-group">
          <TextInputGroupMain icon={<SearchIcon />} inputId="ff-ig1" value={q} onChange={(_e, v) => setQ(v)} placeholder="Name or tag" />
          {q && (
            <TextInputGroupUtilities>
              <Button variant="plain" size="sm" icon={<TimesIcon />} aria-label="Clear filter" onClick={() => setQ("")} />
            </TextInputGroupUtilities>
          )}
        </TextInputGroup>
      </Field>
      <Field id="ff-ig2" label="Retention">
        <TextInputGroup className="pfk-input-group">
          <TextInputGroupMain inputId="ff-ig2" type="number" value={days} onChange={(_e, v) => setDays(v)} />
          <TextInputGroupUtilities><span className="pfk-input-suffix">days</span></TextInputGroupUtilities>
        </TextInputGroup>
      </Field>
    </Form>
  );
}

export const formSections: CheckSection[] = [
  {
    id: "form-fields", title: "Form fields",
    note: "PatternFly's own form fields: a 1px border with 6px corners and PatternFly's hover, focus, error, read-only and disabled states. They are 36px high to line up with default buttons. Labels are 14px medium; help text is 12px under the field. Open select menus keep the app's menu look.",
    rows: [
      { label: "Text input: default, error, disabled, read only", items: <TextInputs /> },
      { label: "Text area", items: <TextAreas /> },
      { label: "Select", items: <Selects /> },
      { label: "Input group", items: <InputGroups /> },
      { label: "Checkbox", items: <Checks /> },
      { label: "Radio", items: <Radios /> },
      { label: "Switch", items: <Switches /> },
    ],
  },
];
