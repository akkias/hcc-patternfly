"use client";

import { useId, useState } from "react";
import css from "./CardLab.module.css";
import { Card } from "./kit/kit";
import { Button } from "./ui/button";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";

const states = ["Default", "Loading", "Empty", "Error", "Restricted", "Stale", "Long content"] as const;
const titles = ["Fleet availability", "Kernel update", "Cluster health", "Patch rollout", "Attention queue", "Change window"];
const trend = [98.2,98.5,98.3,98.8,98.6,98.7,98.1,97.8,98.1,98.4,98.3,98.9,99.1,98.9,99.3,99.6];
const health = [["Healthy", 11], ["Warning", 3], ["Unknown", 1]] as const;

function Trend() {
  const fill = useId();
  const [week, setWeek] = useState(false);
  const data = week ? trend : trend.slice(-8);
  const points = data.map((n,i) => [i * 296 / (data.length - 1), 6 + (100 - n) * 33]);
  const path = points.slice(1).reduce((d,[x,y],i) => {
    const [prev, height] = points[i];
    const middle = (prev+x)/2;
    return d + ` C${middle},${height} ${middle},${y} ${x},${y}`;
  }, `M0,${points[0][1]}`);
  return <>
    <div className={css.line}><strong className={css.number}>99.6<small>%</small></strong>
      <button type="button" aria-label="Show seven days instead of 24 hours" aria-pressed={week} onClick={() => setWeek(!week)}>{week ? "7 days" : "24 hours"} ⇄</button>
    </div>
    <span className={css.good}>↑ {(99.6 - data[0]).toFixed(1)} percentage points</span>
    <svg className={css.plot} role="img" aria-label={`Availability from ${data[0]}% to 99.6%, low of ${Math.min(...data)}%`} viewBox="0 0 305 96" preserveAspectRatio="none">
      <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".38"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      <path d="M0 20H304 M0 46H304 M0 72H304" stroke="currentColor" strokeOpacity=".23" strokeDasharray="3 5"/>
      <path d={path+" L296 96 H0Z"} fill={`url(#${fill})`}/>
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5"/>
      <circle cx="296" cy="19.2" r="9" fill="currentColor" opacity=".2"/>
      <circle cx="296" cy="19.2" r="4" fill="currentColor"/>
    </svg>
    <div className={css.line}><span>{week ? "7 days ago" : "24 hours ago"}</span><span>Now</span></div>
  </>;
}

function Content({ index, long }: { index: number; long: boolean }) {
  const [open, setOpen] = useState(false);
  const host = long ? "ocp-production-ap-southeast-warehouse-inventory-reconciliation-worker-000237" : "rhel-prod-07";
  switch (index) {
    case 0: return <Trend />;
    case 1: return <>
      <strong className={css.warn}>Reboot required</strong>
      <p><b>{host}</b> is one of three affected workers across two clusters.</p>
      <button type="button" className={css.primary} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Hide impact" : "Review impact"} {open ? "↑" : "↓"}</button>
      {open && <p>Allow four minutes per host. Drain one worker at a time. This preview cannot start a run.</p>}
    </>;
    case 2: return <>
      <div className={css.split}>
        <div className={css.ring}><strong className={css.number}>15</strong>clusters</div>
        <div className={css.legend}>{health.map(([label,n]) => <div key={label}><i/>{label}<b>{n}</b></div>)}</div>
      </div>
      <span>4 clusters need review</span>
    </>;
    case 3: return <>
      <div className={css.line}><strong className={css.number}>68%</strong><span>17 of 25 hosts</span></div>
      <div className={css.segments} role="progressbar" aria-label="Hosts patched" aria-valuenow={17} aria-valuemax={25}>{Array.from({length:25},(_,i)=><i key={i} data-done={i<17}/>)}</div>
      <p>Running on {host}</p>
      <details><summary>Execution details</summary><p>Batch 4 of 5 · 8 hosts remaining. The next batch waits for all health checks.</p></details>
    </>;
    case 4: return <>{[host,"ocp-prod-west","api-prod-ams-01"].map((name,i) =>
      <details key={name}><summary><i className={css.dot}/>{name}</summary><p>{["Update the kernel before the change freeze.","Two workers report memory pressure.","Last check-in was 7 days ago."][i]}</p></details>)}</>;
    default: return <>
      <div className={css.line}><strong className={css.number}>02:00</strong><span>UTC · 14 Dec</span></div>
      <div className={css.window}><b>Production maintenance</b><span>02:00 – 02:45 UTC</span></div>
      <details><summary>View schedule</summary><p>02:00 · Drain workers<br/>02:15 · Apply updates<br/>02:35 · Verify health</p></details>
    </>;
  }
}

export function CardLab() {
  const id = useId();
  const [state, setState] = useState<typeof states[number]>("Default");
  const [narrow, setNarrow] = useState(false);
  const [recovered, setRecovered] = useState<number[]>([]);
  return <div className={css.lab}>
    <div className={css.tools}>
      <ToggleGroup type="single" spacing={0} aria-label="State" value={state} onValueChange={(v) => { if (v) { setState(v as typeof states[number]); setRecovered([]); } }}>
        {states.map((x) => <ToggleGroupItem key={x} value={x}>{x}</ToggleGroupItem>)}
      </ToggleGroup>
      <Button variant="outline" size="sm" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>{narrow ? "Full width" : "320 px wide"}</Button>
    </div>
    <div className={css.grid} data-narrow={narrow}>
      {titles.map((title,i) => {
        const current = recovered.includes(i) ? "Default" : state;
        const long = current === "Long content";

        return <Card key={title} level={3} id={id+i} aria-busy={current==="Loading"} className={css.card} title={<>{title}{long && " · Asia Pacific warehouse production environment"}</>}>
          <div className={css.content}>
            {current==="Stale" && <strong className={css.warn}>Last sync 9 h ago</strong>}
            {current==="Loading" ? <div className={css.loading}>Loading…<i/><i/><i/></div>
            : current==="Restricted" ? <p>Access restricted. Ask a workspace administrator for read access.</p>
            : current==="Empty" ? <p>No records in this workspace. Data will appear after the first sync.</p>
            : current==="Error" ? <><p>Couldn’t load this sample.</p><button type="button" onClick={() => setRecovered(a => [...a,i])}>Retry</button></>
            : <Content index={i} long={long}/>}
          </div>
        </Card>;
      })}
    </div>
  </div>;
}
