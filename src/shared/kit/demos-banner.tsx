"use client";

import { useState } from "react";
import type { CheckSection } from "@shared/ComponentCheck";
import { BookOpen, Box, Code, Cpu, Sparkles, Star, Wallet, WarningCircleSolid, WarningTriangleSolid } from "@shared/icons";
import { AnsibleLogo } from "@shared/logos/ansible";
import { RedhatLogo } from "@shared/logos/redhat";
import { SlackMark } from "@shared/logos/integrations";
import { Button, Modal, ModalVariant } from "@patternfly/react-core";
import { AppTile, BannerArt, BannerCard, BannerDialogArt, BannerDialogBody, BannerDialogHead, ConnectPair } from "./Banner";
import { Bars, Figure, Facts, SegBar, ServiceCard, ServiceCardSkeleton, type ServiceHue } from "./ServiceCard";
import { bannerDialogClass, type BannerHue } from "./banner-util";

const grid: React.CSSProperties = { display: "grid", gap: "1rem", width: "100%", gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))" };
const list: React.CSSProperties = { ...grid, listStyle: "none", margin: 0, padding: 0 };
const stack: React.CSSProperties = { display: "grid", gap: "1rem", width: "100%" };

const starDemo = <Button size="sm" variant="plain" aria-label="Star (sample)" icon={<Star />} />;

const rhelLive = { figure: <Figure value="128" label="systems" />, visual: <SegBar label="2 critical, 14 important" parts={[{ value: 2, className: "sev-critical" }, { value: 14, className: "sev-important" }, { value: 112 }]} />, facts: <Facts items={[{ lead: <WarningCircleSolid className="sev-critical" aria-hidden />, value: "2", label: "Critical risk" }, { lead: <WarningTriangleSolid className="sev-important" aria-hidden />, value: "14", label: "Important risk" }, { value: "4 min ago", label: "Latest check-in" }]} /> };
const subsLive = { figure: <Figure value="42" label="active" />, visual: <SegBar label="3 expiring soon" parts={[{ value: 3, className: "sev-moderate" }, { value: 39 }]} />, facts: <Facts items={[{ value: "0", label: "Expired" }, { value: "3", label: "Expiring soon" }, { value: "in 9 days", label: "Next to expire" }]} /> };

function ServicesInUse({ size }: { size: "lead" | "compact" }) {
  return (
    <ul style={list}>
      <li><ServiceCard id="rhel" size={size} href="#service-card" tone="blue" group="Platforms" name="Red Hat Enterprise Linux" logo={<RedhatLogo title="" mode="light" />} description="Systems, advisories and compliance for every RHEL host." star={starDemo} live={rhelLive} /></li>
      {size === "lead"
        ? <li><ServiceCard id="ansible" size={size} href="#service-card" tone="teal" group="Automation" name="Ansible" logo={<AnsibleLogo title="" mode="light" />} description="Job templates, schedules and runs." star={starDemo} live={{ figure: <Figure value="94%" label="of jobs succeeded" />, visual: <Bars label="Jobs a day this week" values={[6, 8, 5, 9, 7, 8, 4]} />, facts: <Facts items={[{ value: "3", label: "Failed in 24 h" }, { value: "52", label: "Finished runs" }, { value: "2 h ago", label: "Last run" }]} /> }} /></li>
        : <li><ServiceCard id="subscriptions" href="#service-card" tone="yellow" group="Management" name="Subscriptions" logo={<Wallet />} description="Track subscription capacity against what is deployed." star={starDemo} live={subsLive} /></li>}
      <li><ServiceCardSkeleton size={size} live="seg" /></li>
    </ul>
  );
}

function ServicesNotSetUp() {
  const items: [ServiceHue, React.ReactNode, string, string, string][] = [
    ["blue", <Box key="b" />, "Platforms", "Image Builder", "Build customized RHEL images for cloud, edge and bare metal."],
    ["teal", <Code key="c" />, "Automation", "Ansible Lightspeed", "Generative AI assistance for writing Ansible content."],
    ["yellow", <Wallet key="w" />, "Management", "Cost Management", "Distribute and forecast hybrid cloud spend."],
  ];
  return (
    <ul style={list}>
      {items.map(([hue, icon, group, name, line]) => (
        <li key={name}><ServiceCard id={name} href="#service-card" tone={hue} group={group} name={name} logo={icon} description={line} star={starDemo} action={<Button size="sm" variant="secondary">Set up</Button>} /></li>
      ))}
    </ul>
  );
}

function TwoTier() {
  return (
    <div style={stack}>
      <BannerCard layout="feature" hue="blue" shape={2} art={<AppTile size="lg"><Cpu /></AppTile>} eyebrow="Platforms · not set up in Production" title="Set up OpenShift AI" text="Train, serve and monitor models on OpenShift. The setup guide walks through it step by step." actions={<Button variant="primary">See the setup steps</Button>} />
      <BannerCard layout="row" hue="gray" shape={1} art={<AppTile><BookOpen /></AppTile>} title="Read about OpenShift AI first" text="What it does, what it needs and what it costs, in Red Hat's documentation." actions={<Button variant="secondary">Open the documentation</Button>} />
    </div>
  );
}

function Hues() {
  const hues: BannerHue[] = ["blue", "teal", "green", "yellow", "gray", "ai"];
  return (
    <div style={{ ...grid, gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))" }}>
      {hues.map((h, i) => (
        <div key={h} style={{ display: "grid", gap: "0.375rem" }}>
          <BannerArt hue={h} shape={(i % 4) as 0 | 1 | 2 | 3} size="sm">{h === "ai" ? <AppTile size="sm"><Sparkles /></AppTile> : null}</BannerArt>
          <span style={{ fontSize: "0.75rem" }}>{h === "ai" ? "ai (Ask Red Hat only)" : h}</span>
        </div>
      ))}
    </div>
  );
}

function Connect() {
  return (
    <div style={{ ...grid, gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))" }}>
      {(["idle", "busy", "done"] as const).map((st) => (
        <div key={st} style={{ display: "grid", gap: "0.375rem" }}>
          <BannerArt hue="yellow" shape={1}><ConnectPair size="md" from={<RedhatLogo title="" mode="light" />} to={<SlackMark />} state={st} /></BannerArt>
          <span style={{ fontSize: "0.75rem" }}>{st === "idle" ? "Ready" : st === "busy" ? "Connecting (dots travel)" : "Connected"}</span>
        </div>
      ))}
    </div>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open a banner dialog</Button>
      <Modal variant={ModalVariant.small} isOpen={open} onEscapePress={() => setOpen(false)} className={`${bannerDialogClass} hcc-banner-modal`} aria-labelledby="banner-dialog-title" aria-describedby="banner-dialog-text">
        <BannerDialogArt hue="yellow" shape={1} onClose={() => setOpen(false)}>
          <ConnectPair from={<RedhatLogo title="" mode="light" />} to={<SlackMark />} />
        </BannerDialogArt>
        <BannerDialogBody>
          <BannerDialogHead>
            <h2 id="banner-dialog-title" className="hcc-banner-dialog-title">Connect Slack</h2>
            <p id="banner-dialog-text" className="hcc-banner-dialog-text">Send Production events to Slack.</p>
          </BannerDialogHead>
          <div className="hcc-banner-dialog-actions">
            <Button variant="link" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setOpen(false)}>Connect Slack</Button>
          </div>
        </BannerDialogBody>
      </Modal>
    </>
  );
}

export const bannerSections: CheckSection[] = [
  {
    id: "service-card",
    title: "Service card",
    note: "The one card for a service, wherever services are shown as cards. Two sizes by importance: large for the platforms you run, compact for everything else. In use, it adds the live figure, a bar and the same three facts in the plain body and opens the service; not set up, its action is Set up. Places that list services as rows (switchers, sidebars, search) keep their rows.",
    rows: [
      { label: "In use, large", items: <ServicesInUse size="lead" /> },
      { label: "In use, compact", items: <ServicesInUse size="compact" /> },
      { label: "Not set up", items: <ServicesNotSetUp /> },
    ],
  },
  {
    id: "banners",
    title: "Banner cards",
    note: "For discovering and setting things up only: a service nobody has set up, Integrations, Get started, sharing and the welcome. A soft wash of one hue with light app tiles, then a title, one line and one action. Never on dense pages, where colour means severity. Hues follow the catalog groups; no red, and purple only for Ask Red Hat.",
    rows: [
      { label: "Two tiers", items: <TwoTier /> },
      { label: "Hues", items: <Hues /> },
      { label: "Connect", items: <Connect /> },
      { label: "Dialog", items: <DialogDemo /> },
    ],
  },
];
