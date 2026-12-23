"use client";

import { useState } from "react";
import { Button, Card, CardBody, Label } from "@patternfly/react-core";
import { CheckCircleIcon, ExclamationCircleIcon, ExclamationTriangleIcon } from "@shared/pf/pf-icons";

export type UsageSegment = { id: string; label: string; value: number };

export type UsageMeterProps = {
  label: string;
  segments: UsageSegment[];
  limit: number;

  unit?: string;

  warnAt?: number;
};

const n = (v: number) => v.toLocaleString("en-US");

export function UsageMeter({ label, segments, limit, unit = "", warnAt = 0.9 }: UsageMeterProps) {
  const [pinned, setPinned] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const used = segments.reduce((a, g) => a + g.value, 0);
  const over = Math.max(0, used - limit);
  const scale = Math.max(limit, used, 1);
  const state = over > 0 ? "over" : limit > 0 && used / limit >= warnAt ? "near" : "ok";
  const focus = peek ?? pinned;
  const of = `${n(used)} of ${n(limit)}${unit ? ` ${unit}` : ""}`;
  const share = (v: number) => (limit > 0 ? `${Math.round((v / limit) * 100)}%` : "0%");

  const pin = (g: UsageSegment) => {
    const next = pinned === g.id ? null : g.id;
    setPinned(next);
    setSaid(next ? `${g.label}: ${n(g.value)}${unit ? ` ${unit}` : ""}, ${share(g.value)} of the limit` : "Showing all usage");
  };

  return (
    <Card className="hcc-usage" data-state={state} isCompact>
      <CardBody className="hcc-usage-body">
        <div className="hcc-usage-head">
          <div className="hcc-usage-titles">
            <span className="hcc-usage-label">{label}</span>
            <span className="hcc-usage-total"><strong>{n(used)}</strong> of {n(limit)}{unit ? ` ${unit}` : ""}</span>
          </div>
          <Label variant="outline" isCompact status={state === "over" ? "danger" : state === "near" ? "warning" : "success"}
            icon={state === "over" ? <ExclamationCircleIcon /> : state === "near" ? <ExclamationTriangleIcon /> : <CheckCircleIcon />}>
            {state === "over" ? `Over by ${n(over)}` : state === "near" ? "Near limit" : "Within limit"}
          </Label>
        </div>

        <div className="hcc-usage-track">
          <div className="hcc-usage-bar" role="img" aria-label={`${label}: ${of} used${over > 0 ? `, over by ${n(over)}` : ""}`} data-focus={focus ? "" : undefined}>
            {segments.map((g, i) => (
              <span key={g.id} className="hcc-usage-seg" data-i={i % 5} data-on={focus === g.id || undefined} style={{ flexGrow: g.value, flexBasis: 0 }} />
            ))}
            {used < scale && <span className="hcc-usage-free" style={{ flexGrow: scale - used, flexBasis: 0 }} />}
            {over > 0 && <span className="hcc-usage-overage" style={{ left: `${(limit / scale) * 100}%` }} />}
          </div>
          {over > 0 && (
            <span className="hcc-usage-marker" style={{ left: `${(limit / scale) * 100}%` }} aria-hidden>
              <span>Limit {n(limit)}</span>
            </span>
          )}
        </div>

        <ul className="hcc-usage-legend" aria-label={`${label} by group`}>
          {segments.map((g, i) => (
            <li key={g.id}>
              <Button variant="plain" size="sm" className="hcc-usage-key" aria-pressed={pinned === g.id}
                onClick={() => pin(g)}
                onPointerEnter={() => setPeek(g.id)} onPointerLeave={() => setPeek(null)}
                onFocus={() => setPeek(g.id)} onBlur={() => setPeek(null)}>
                <span className="hcc-usage-swatch" data-i={i % 5} aria-hidden />
                <span className="hcc-usage-key-label">{g.label}</span>
                <span className="hcc-usage-key-value">{n(g.value)}</span>
                <span className="hcc-usage-key-share">{share(g.value)}</span>
              </Button>
            </li>
          ))}
          {over === 0 && <li className="hcc-usage-left">{n(limit - used)} left</li>}
        </ul>
        <span role="status" className="pf-v6-screen-reader">{said}</span>
      </CardBody>
    </Card>
  );
}
