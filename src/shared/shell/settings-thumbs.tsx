export type ThumbKind = "shell" | "density" | "theme" | "glass" | "home";

const B = { fill: "currentColor" } as const;
const svg = (children: React.ReactNode) => <svg viewBox="0 0 80 45" preserveAspectRatio="none" aria-hidden focusable="false">{children}</svg>;

const SHELL: Record<string, React.ReactNode> = {

  sidebar: (<><rect x="2" y="2" width="20" height="41" rx="2" {...B} opacity=".16" /><rect x="5" y="6" width="10" height="3" rx="1" {...B} opacity=".7" /><rect x="5" y="14" width="14" height="2" rx="1" {...B} opacity=".4" /><rect x="5" y="19" width="14" height="2" rx="1" {...B} opacity=".4" /><rect x="5" y="24" width="14" height="2" rx="1" {...B} opacity=".4" /><rect x="26" y="5" width="22" height="3" rx="1" {...B} opacity=".6" /><rect x="26" y="13" width="52" height="1" {...B} opacity=".3" /><rect x="26" y="19" width="52" height="2" rx="1" {...B} opacity=".2" /><rect x="26" y="25" width="52" height="2" rx="1" {...B} opacity=".2" /><rect x="26" y="31" width="52" height="2" rx="1" {...B} opacity=".2" /><rect x="26" y="37" width="40" height="2" rx="1" {...B} opacity=".2" /></>),

  masthead: (<><rect x="2" y="2" width="76" height="6" rx="1" {...B} opacity=".22" /><rect x="4" y="4" width="8" height="2" rx="1" {...B} opacity=".7" /><rect x="16" y="4" width="8" height="2" rx="1" {...B} opacity=".45" /><rect x="26" y="4" width="8" height="2" rx="1" {...B} opacity=".45" /><rect x="36" y="4" width="8" height="2" rx="1" {...B} opacity=".45" /><rect x="4" y="11" width="10" height="3" rx="1.5" {...B} opacity=".35" /><rect x="16" y="11" width="10" height="3" rx="1.5" {...B} opacity=".18" /><rect x="28" y="11" width="10" height="3" rx="1.5" {...B} opacity=".18" /><rect x="4" y="18" width="22" height="3" rx="1" {...B} opacity=".6" /><rect x="4" y="25" width="35" height="16" rx="2" {...B} opacity=".14" /><rect x="42" y="25" width="34" height="16" rx="2" {...B} opacity=".14" /></>),

  pf: (<><rect x="2" y="2" width="76" height="6" rx="1" {...B} opacity=".22" /><rect x="4" y="4" width="8" height="2" rx="1" {...B} opacity=".7" /><rect x="2" y="10" width="18" height="33" rx="1" {...B} opacity=".16" /><rect x="5" y="14" width="12" height="2" rx="1" {...B} opacity=".4" /><rect x="5" y="19" width="12" height="2" rx="1" {...B} opacity=".4" /><rect x="5" y="24" width="12" height="2" rx="1" {...B} opacity=".4" /><rect x="23" y="10" width="55" height="9" rx="1" {...B} opacity=".2" /><rect x="26" y="13" width="18" height="3" rx="1" {...B} opacity=".6" /><rect x="23" y="22" width="55" height="9" rx="2" {...B} opacity=".12" /><rect x="23" y="34" width="55" height="9" rx="2" {...B} opacity=".12" /></>),
};
const PAGE = (<><rect x="4" y="5" width="22" height="3" rx="1" {...B} opacity=".6" /><rect x="4" y="13" width="72" height="12" rx="2" {...B} opacity=".14" /><rect x="4" y="29" width="72" height="12" rx="2" {...B} opacity=".14" /></>);

const HOME: Record<string, React.ReactNode> = {
  dashboard: (<><rect x="4" y="4" width="72" height="3" rx="1" {...B} opacity=".2" /><rect x="4" y="10" width="35" height="14" rx="1" {...B} opacity=".14" /><rect x="41" y="10" width="35" height="14" rx="1" {...B} opacity=".14" /><rect x="4" y="27" width="16" height="14" rx="1" {...B} opacity=".14" /><rect x="22.5" y="27" width="16" height="14" rx="1" {...B} opacity=".14" /><rect x="41" y="27" width="16" height="14" rx="1" {...B} opacity=".14" /><rect x="60" y="27" width="16" height="14" rx="1" {...B} opacity=".14" /></>),
  briefing: (<><rect x="4" y="4" width="46" height="3" rx="1" {...B} opacity=".3" /><rect x="4" y="10" width="46" height="3" rx="1" {...B} opacity=".2" /><rect x="4" y="16" width="46" height="3" rx="1" {...B} opacity=".2" /><rect x="53" y="4" width="23" height="37" rx="1" {...B} opacity=".12" /></>),
  foryou: (<><rect x="12" y="4" width="56" height="5" rx="1" {...B} opacity=".3" /><rect x="12" y="12" width="56" height="5" rx="1" {...B} opacity=".2" /><rect x="12" y="20" width="56" height="5" rx="1" {...B} opacity=".2" /></>),
};

function rows(compact: boolean) {
  const n = compact ? 7 : 5;
  const step = compact ? 5.5 : 8;
  return svg(Array.from({ length: n }, (_, i) => <rect key={i} x="6" y={5 + i * step} width="68" height="3" rx="1" {...B} opacity={i === 0 ? ".4" : ".2"} />));
}

const pane = (tone: "light" | "dark") => (
  <span className="hcc-settings-pane" data-tone={tone}>
    {svg(<><rect x="5" y="5" width="70" height="5" rx="1" {...B} opacity=".2" /><rect x="5" y="14" width="70" height="26" rx="2" {...B} opacity=".08" /></>)}
  </span>
);

export function SettingsThumb({ kind, value }: { kind: ThumbKind; value: string }) {
  if (kind === "theme") {
    return (
      <span className="hcc-settings-thumb hcc-settings-thumb--panes" aria-hidden>
        {value === "dark" ? pane("dark") : value === "light" ? pane("light") : <>{pane("light")}{pane("dark")}</>}
      </span>
    );
  }
  if (kind === "glass") {

    return (
      <span className="hcc-settings-thumb" data-swatch={value} aria-hidden>
        {svg(<><rect x="10" y="7" width="60" height="31" rx="3" className="hcc-settings-glass-pane" /><rect x="15" y="12" width="22" height="3" rx="1" {...B} opacity=".55" /><rect x="15" y="20" width="50" height="13" rx="2" {...B} opacity=".12" /></>)}
      </span>
    );
  }
  return (
    <span className="hcc-settings-thumb" aria-hidden>
      {kind === "density" ? rows(value === "compact") : svg((kind === "home" ? HOME[value] : SHELL[value]) ?? PAGE)}
    </span>
  );
}
