"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { resolve } from "@shared/shell/model";
import {
  Card, CardBody, CardHeader, CardTitle, ClipboardCopy, Divider,
  Modal, ModalVariant, Progress, ProgressMeasureLocation, ProgressSize, Tab, Tabs, TabTitleText,
} from "@patternfly/react-core";
import { ArrowRight, Check, CheckCircleSolid, ChevronDown, Circle, ExternalLink, Sparkles } from "@shared/icons";
import { shell } from "@shared/shell/state";
import { Button } from "@shared/ui/button";
import { Lbl } from "@shared/pf/Lbl";
import { PageHeader } from "@shared/kit/PageHeader";
import { AppTile, BannerCard, BannerDialogArt, BannerDialogBody, BannerDialogHead, BannerWindow } from "@shared/kit/Banner";
import { bannerDialogClass } from "@shared/kit/banner-util";
import { RedhatLogo } from "@a/components/logos/redhat";
import { OpenshiftLogo } from "@a/components/logos/openshift";
import { AnsibleLogo } from "@a/components/logos/ansible";
import { guide } from "@a/data/stores";
import { CONSOLE_GUIDE, guideFor, GUIDE_SERVICES, type Guide, type GuideStep } from "@a/data/seed/get-started";
import { getWorkspace } from "@a/data/seed/services";
import { useGuideProgress } from "./progress";

const useWs = () => resolve(usePathname() ?? "/").ws;

const STATE = {
  done: { label: "Done", tone: "success" },

  next: { label: "Next", tone: "info" },
  todo: { label: "Not started", tone: "neutral" },
} as const;

function StepRow({ g, step, index, done, proof, isNext, open, onToggle }: { g: Guide; step: GuideStep; index: number; done: boolean; proof: string | null; isNext: boolean; open: boolean; onToggle: () => void }) {
  const WS = useWs();
  const status = done ? "done" : isNext ? "next" : "todo";
  const panel = `step-${g.id}-${step.id}`;
  return (
    <li className="hcc-gs-step" data-state={status}>
      <button type="button" className="hcc-gs-step-head" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        <span aria-hidden className="hcc-gs-chip">{done ? <Check /> : index + 1}</span>
        <span className="hcc-gs-step-text">
          <span className="hcc-gs-step-title">{step.title}</span>
          <span className="hcc-gs-step-sub">{proof ?? `About ${step.minutes} min · ${step.action.label}`}</span>
        </span>
        <Lbl tone={STATE[status].tone} icon={done ? <Check /> : undefined}>{STATE[status].label}</Lbl>
        <span aria-hidden className="hcc-gs-chevron"><ChevronDown /></span>
      </button>
      {open && (
        <div id={panel} className="hcc-gs-step-body">
          <p className="hcc-gs-step-desc">{step.body}</p>
          {step.command && (
            <ClipboardCopy isReadOnly isCode hoverTip="Copy" clickTip="Copied" className="hcc-gs-command">{step.command}</ClipboardCopy>
          )}
          <div className="hcc-gs-step-actions">
            {step.action.external ? (
              <Button size="sm" variant={isNext ? "default" : "outline"} asChild>
                <a href={step.action.href} target="_blank" rel="noreferrer">
                  {step.action.label} <ExternalLink aria-hidden />
                  <span className="pf-v6-screen-reader"> (opens in a new tab)</span>
                </a>
              </Button>
            ) : (
              <Button size="sm" variant={isNext ? "default" : "outline"} title={`Opens /${WS}${step.action.href} in the full console`}>
                {step.action.label} <ArrowRight aria-hidden />
              </Button>
            )}
            {!proof && (
              <Button size="sm" variant="ghost" aria-pressed={done} onClick={() => guide.toggle(WS, `${g.id}:${step.id}`)}>
                {done ? "Mark not done" : "Mark done"}
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function Checklist({ g, title }: { g: Guide; title: string }) {
  const WS = useWs();
  const { steps, done, total, next } = useGuideProgress(WS, g);

  const [open, setOpen] = useState<Set<string>>(() => new Set(next ? [next] : []));
  const toggle = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const pct = total ? Math.round((done / total) * 100) : 100;
  const left = steps.filter((s) => !s.done).reduce((m, s) => m + s.step.minutes, 0);
  return (
    <Card className="hcc-gs-card">
      <CardHeader
        actions={{
          actions: (
            <span className="hcc-gs-progress">
              <Progress value={pct} size={ProgressSize.sm} measureLocation={ProgressMeasureLocation.none} aria-label={`${title}: ${pct}% done`} variant={done === total ? "success" : undefined} className="hcc-gs-progress-bar" />
              <span className="hcc-gs-pct">{pct}%</span>
            </span>
          ),
          hasNoOffset: true,
        }}
      >
        <CardTitle>
          <span className="hcc-gs-card-title">{title}</span>
          <span className="hcc-gs-card-sub">{done === total ? `All ${total} steps done` : `${done} of ${total} steps done · about ${left} min left`}</span>
        </CardTitle>
      </CardHeader>
      <Divider />
      <CardBody className="hcc-gs-card-body">
        <ol className="hcc-gs-steps">
          {steps.map((s, i) => (
            <StepRow key={s.step.id} g={g} step={s.step} index={i} done={s.done} proof={s.proof} isNext={s.step.id === next} open={open.has(s.step.id)} onToggle={() => toggle(s.step.id)} />
          ))}
        </ol>
      </CardBody>
    </Card>
  );
}

function Learn({ g, topic }: { g: Guide; topic: string }) {
  return (
    <Card className="hcc-gs-card">
      <CardHeader><CardTitle><span className="hcc-gs-card-title">Learn more</span></CardTitle></CardHeader>
      <Divider />
      <ul className="hcc-gs-learn">
        {g.learn.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noreferrer">
              <span>{l.label}</span>
              <ExternalLink aria-hidden />
              <span className="pf-v6-screen-reader"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
        <li>
          <button type="button" className="hcc-gs-ask" onClick={() => shell.setAsk(true)} aria-label={`Ask Red Hat about ${topic}`}>
            <Sparkles aria-hidden />
            <span>Ask Red Hat about {topic}</span>
          </button>
        </li>
      </ul>
    </Card>
  );
}

function GuideTitle({ g, label }: { g: Guide; label: string }) {
  const WS = useWs();
  const { done, total } = useGuideProgress(WS, g);
  return (
    <TabTitleText>
      <span className="hcc-gs-tab">
        {label}
        {done === total ? <CheckCircleSolid className="hcc-gs-tab-done" role="img" aria-label="all done" /> : <span className="hcc-gs-tab-count">{done}/{total}</span>}
      </span>
    </TabTitleText>
  );
}

function Tour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const WS = useWs();
  const { steps, done, total } = useGuideProgress(WS, CONSOLE_GUIDE);
  const name = getWorkspace(WS)?.name ?? WS;
  const left = steps.filter((s) => !s.done).reduce((m, s) => m + s.step.minutes, 0);
  return (
    <Modal variant={ModalVariant.small} isOpen={open} onEscapePress={onClose} className={`${bannerDialogClass} hcc-banner-modal`} aria-labelledby="gs-tour-title" aria-describedby="gs-tour-text">
      <BannerDialogArt hue="blue" shape={2} onClose={onClose}>
        <BannerWindow>
          <ul className="hcc-gs-tour-list">
            {steps.map((s) => (
              <li key={s.step.id} data-done={s.done || undefined}>
                {s.done ? <CheckCircleSolid aria-hidden /> : <Circle aria-hidden />}
                <span>{s.step.title}</span>
              </li>
            ))}
          </ul>
        </BannerWindow>
      </BannerDialogArt>
      <BannerDialogBody>
        <BannerDialogHead align="start">
          <h2 id="gs-tour-title" className="hcc-banner-dialog-title">Welcome to {name}</h2>
          <p id="gs-tour-text" className="hcc-banner-dialog-text">
            RHEL, OpenShift and Ansible in one place. {done === total ? `All ${total} setup steps are done.` : `${done} of ${total} setup steps are done, about ${left} minutes left.`}
          </p>
        </BannerDialogHead>
        <div className="hcc-banner-dialog-actions">
          <Button variant="ghost" onClick={onClose}>Not now</Button>
          <Button onClick={onClose}>{done === total ? "Open Get started" : "Continue setting up"}</Button>
        </div>
      </BannerDialogBody>
    </Modal>
  );
}

export function GetStartedPage() {
  const WS = useWs();
  const p = useGuideProgress(WS, CONSOLE_GUIDE);
  const name = getWorkspace(WS)?.name ?? WS;
  const [tab, setTab] = useState<string>("console");
  const [tour, setTour] = useState(false);
  const service = GUIDE_SERVICES.find((s) => s.id === tab);
  const g = service ? guideFor(service) : CONSOLE_GUIDE;
  return (
    <div className="hcc-gs">
      <div className="hcc-gs-head">
      <PageHeader
        titleId="page-title"
        title="Get started with the Hybrid Cloud Console"
        summary={<p className="hcc-gs-intro">{`${CONSOLE_GUIDE.intro} Progress is kept per workspace; this is ${name}.`}</p>}
        buttons={<Button variant="outline" size="sm" onClick={() => guide.setHidden(WS, !p.hidden)}>{p.hidden ? "Show in the sidebar" : "Hide from the sidebar"}</Button>}
        sticky={false}
      />
      </div>
      <Tabs activeKey={tab} onSelect={(_e, k) => setTab(String(k))} aria-label="Guides" className="hcc-gs-tabs">
        {[
          <Tab key="console" eventKey="console" title={<GuideTitle g={CONSOLE_GUIDE} label="Console" />} />,
          ...GUIDE_SERVICES.map((s) => <Tab key={s.id} eventKey={s.id} title={<GuideTitle g={guideFor(s)} label={s.shortName} />} />),
        ]}
      </Tabs>
      <div className="hcc-gs-content">
        {!service && (
          <BannerCard
            layout="row"
            hue="blue"
            shape={2}
            wide
            art={<><AppTile><RedhatLogo title="" mode="light" /></AppTile><AppTile><OpenshiftLogo title="" mode="light" /></AppTile><AppTile><AnsibleLogo title="" mode="light" /></AppTile></>}
            title={p.done === p.total ? `${name} is set up` : `Welcome to ${name}`}
            text={p.done === p.total ? "Every step is done. The guides stay here for anyone new to the team." : `${p.done} of ${p.total} steps done. The next one is marked below.`}
            actions={<Button variant="outline" size="sm" onClick={() => setTour(true)}>Take the tour</Button>}
          />
        )}
        {service && <p className="hcc-gs-intro">{g.intro}</p>}
        <div className="hcc-gs-grid">
          <Checklist key={g.id} g={g} title={service ? `Set up ${service.shortName}` : "Set up the console"} />
          <Learn g={g} topic={service ? service.shortName : "the Hybrid Cloud Console"} />
        </div>
      </div>
      <Tour open={tour} onClose={() => setTour(false)} />
    </div>
  );
}

export function useConsoleGuide() {
  const WS = useWs();
  return useGuideProgress(WS, CONSOLE_GUIDE);
}
