"use client";

import { EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter } from "@patternfly/react-core";
import { ArrowLeftIcon, WrenchIcon } from "@shared/pf/pf-icons";
import { serviceHref, wsHref, type Resolved } from "./model";
import { ButtonLink, PageFrame } from "./page-frame";

export function StubPage({ r }: { r: Resolved }) {
  const back = r.service
    ? { href: serviceHref(r.ws, r.service.id), label: `${r.service.shortName} overview` }
    : { href: wsHref(r.ws, "components"), label: "Open Components" };
  return (
    <PageFrame service={!!r.service} header={{ title: r.title, summary: r.service ? [r.service.name, ...r.crumbs.slice(1, -1).map((c) => c.label)].join(" · ") : undefined }}>
      <EmptyState titleText="Not on PatternFly yet" headingLevel="h2" icon={WrenchIcon}>
        <EmptyStateBody>
          {r.title} is still being moved to PatternFly. The shell around it works, so the sidebar, search and context bar can all be tried from here.
        </EmptyStateBody>
        <EmptyStateFooter>
          <EmptyStateActions>
            <ButtonLink variant="primary" icon={<ArrowLeftIcon />} href={back.href}>{back.label}</ButtonLink>
          </EmptyStateActions>
          {r.service && (
            <EmptyStateActions>
              <ButtonLink variant="link" href={wsHref(r.ws, "components")}>Components</ButtonLink>
            </EmptyStateActions>
          )}
        </EmptyStateFooter>
      </EmptyState>
    </PageFrame>
  );
}
