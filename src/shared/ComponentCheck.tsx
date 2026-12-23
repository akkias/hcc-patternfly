import css from "./ComponentCheck.module.css";

export type CheckSection = { id: string; title: string; note?: string; rows: { label: string; items: React.ReactNode }[] };
export type CheckGroup = { id: string; title: string; sections: CheckSection[] };

export function ComponentCheck({ kit, groups }: { kit: string; groups: CheckGroup[] }) {
  return (
    <div className={css.wrap}>
      <nav aria-label="Components" className={css.nav}>
        {groups.map((g) => (
          <div key={g.id} className={css.navGroup}>
            <a href={`#${g.id}`} className={css.navTitle}>{g.title}</a>
            <ul>{g.sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ul>
          </div>
        ))}
      </nav>
      <div className={css.main}>
        <p className={css.intro}>These are this shell&apos;s real components, built on {kit}. They follow the theme and the icon library you have chosen.</p>
        {groups.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className={css.group}>
            <h2 id={`${g.id}-title`} className={css.groupTitle}>{g.title}</h2>
            {g.sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className={css.section}>
                <header className={css.head}>
                  <h3 id={`${s.id}-title`} className={css.title}>{s.title}</h3>
                  {s.note && <p className={css.note}>{s.note}</p>}
                </header>
                <div className={css.table}>
                  {s.rows.map((r) => (
                    <div key={r.label} className={css.row}>
                      {s.rows.length > 1 && <span className={css.label}>{r.label}</span>}
                      <div className={css.items}>{r.items}</div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
