"use client";

import { useState } from "react";
import { Alert, AlertActionLink, type AlertVariant } from "@a/components/app/alert";
import { Drawer, type DrawerSide, type DrawerSize } from "@a/components/app/drawer";
import { Button } from "@a/components/ui/button";

const VARIANTS: AlertVariant[] = ["info", "success", "warning", "danger", "custom"];
const TITLE: Record<AlertVariant, string> = {
  info: "Maintenance window starts at 22:00 UTC",
  success: "Remediation playbook finished",
  warning: "Subscription expires in 14 days",
  danger: "Cluster prod-east-2 is degraded",
  custom: "New service available in this workspace",
};
const BODY: Record<AlertVariant, string> = {
  info: "Insights checks pause for about 30 minutes. Nothing you need to do.",
  success: "12 of 12 systems were patched. A reboot is not required.",
  warning: "Renew it to keep receiving updates for 48 RHEL systems.",
  danger: "Two of three etcd members are not responding. Workloads may fail to schedule.",
  custom: "Cost management is now turned on for every cluster here.",
};

const BAR: Record<AlertVariant, { title: string; text?: string; link?: string }> = {
  info: { title: "Maintenance at 22:00 UTC.", text: "Insights checks pause for about 30 minutes.", link: "Details" },
  success: { title: "12 of 12 systems patched.", text: "No reboot needed." },
  warning: { title: "Subscription expires in 14 days.", link: "Renew" },
  danger: { title: "Cluster ocp-prod-west is degraded.", text: "2 of 3 etcd members are responding.", link: "View cluster" },
  custom: { title: "Weekly report is ready.", link: "Open report" },
};

const stack = "grid w-full gap-2";

export function AlertInline() {
  return <div className={stack}>{VARIANTS.map((v) => <Alert key={v} variant={v} title={TITLE[v]}>{BODY[v]}</Alert>)}</div>;
}

export function AlertTitles() {
  return <div className={stack}>{VARIANTS.map((v) => <Alert key={v} variant={v} title={TITLE[v]} />)}</div>;
}

export function AlertActions() {
  return (
    <div className={stack}>
      <Alert variant="danger" title={TITLE.danger} actions={<><Button size="sm">View cluster</Button><Button size="sm" variant="ghost">Open runbook</Button></>}>{BODY.danger}</Alert>
      <Alert variant="warning" title={TITLE.warning} actions={<><AlertActionLink>Renew subscription</AlertActionLink><AlertActionLink>Remind me later</AlertActionLink></>}>{BODY.warning}</Alert>
      <Alert variant="info" title={TITLE.info} actions={<Button size="sm" variant="outline">View schedule</Button>} />
    </div>
  );
}

export function AlertDismissible() {
  const [shown, setShown] = useState<AlertVariant[]>(VARIANTS);
  return (
    <div className={stack}>
      {shown.map((v) => <Alert key={v} variant={v} title={TITLE[v]} onClose={() => setShown((s) => s.filter((x) => x !== v))} />)}
      {shown.length < VARIANTS.length && <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setShown(VARIANTS)}>Show them again</Button>}
    </div>
  );
}

export function AlertBars() {
  const [shown, setShown] = useState(true);
  return (
    <div className={stack}>
      {VARIANTS.map((v) => <Alert key={v} look="bar" variant={v} title={BAR[v].title} actions={BAR[v].link && <AlertActionLink>{BAR[v].link}</AlertActionLink>}>{BAR[v].text}</Alert>)}
      {shown ? (
        <Alert look="bar" title={BAR.info.title} onClose={() => setShown(false)}>{BAR.info.text}</Alert>
      ) : (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setShown(true)}>Show it again</Button>
      )}
    </div>
  );
}

export function AlertPlain() {
  return <div className={stack}>{VARIANTS.map((v) => <Alert key={v} variant={v} appearance="plain" title={`${TITLE[v]}.`}>{BODY[v]}</Alert>)}</div>;
}

export function AlertToast() {
  const [open, setOpen] = useState(true);
  return open ? (
    <Alert variant="success" appearance="toast" className="w-88 max-w-full" title={TITLE.success} onClose={() => setOpen(false)} actions={<AlertActionLink>View job</AlertActionLink>}>
      {BODY.success}
    </Alert>
  ) : (
    <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Show the toast again</Button>
  );
}

const ROWS = Array.from({ length: 24 }, (_, i) => `Item ${i + 1}`);

function DrawerDemo({ side, size, footer = true }: { side: DrawerSide; size: DrawerSize; footer?: boolean }) {
  const [open, setOpen] = useState(false);
  const label = `${side === "left" ? "Left" : "Right"}, ${size === "sm" ? "small" : size === "md" ? "medium" : "large"}`;
  return (
    <Drawer
      open={open}
      onOpenChange={setOpen}
      side={side}
      size={size}
      trigger={<Button variant="outline">{label}</Button>}
      title="System details"
      subtitle={`${label} drawer: ${size === "sm" ? "24" : size === "md" ? "28" : "36"} rem wide`}
      footer={footer ? (
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={() => setOpen(false)}>Save</Button>
        </div>
      ) : undefined}
    >
      <div className="grid gap-3 p-4">
        <p className="text-muted-foreground">The body scrolls on its own while the header and footer stay put. Press Esc or the close button to leave; focus goes back to the button that opened it.</p>
        <ul className="divide-y rounded-lg border">
          {ROWS.map((r) => <li key={r} className="px-3 py-2">{r}</li>)}
        </ul>
      </div>
    </Drawer>
  );
}

export function DrawerSizes() {
  return <><DrawerDemo side="right" size="sm" /><DrawerDemo side="right" size="md" /><DrawerDemo side="right" size="lg" /></>;
}

export function DrawerLeft() {
  return <><DrawerDemo side="left" size="sm" footer={false} /><DrawerDemo side="left" size="md" /></>;
}
