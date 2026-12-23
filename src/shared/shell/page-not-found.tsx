"use client";

import { usePathname } from "next/navigation";
import { EmptyState, EmptyStateActions, EmptyStateBody, EmptyStateFooter } from "@patternfly/react-core";
import { getWorkspace } from "@a/data/seed/services";
import { HomeIcon, SearchIcon } from "@shared/pf/pf-icons";
import { DEFAULT_WS, resolve, serviceHref, wsHref } from "./model";
import { ButtonLink, PageFrame, ReadOnlyTop, usePageFocus } from "./page-frame";

export function NotFoundPage() {
  const path = usePathname() ?? "/";
  usePageFocus(path);
  const r = resolve(path);
  const wsKnown = !!getWorkspace(r.ws);
  const home = wsHref(wsKnown ? r.ws : DEFAULT_WS);
  const title = wsKnown ? "Page not found" : "Workspace not found";
  const body = wsKnown
    ? `Nothing lives at ${path}. It may have moved, or the link is wrong.`
    : `There is no workspace called “${r.ws}”. It may have been renamed, or you may not have access to it.`;
  return (
    <>
      {wsKnown && <ReadOnlyTop r={r} />}
      <PageFrame header={{ title, sticky: false }}>
        <EmptyState titleText={wsKnown ? "Nothing here" : "No such workspace"} headingLevel="h2" icon={SearchIcon}>
          <EmptyStateBody>{body}</EmptyStateBody>
          <EmptyStateFooter>
            <EmptyStateActions>
              <ButtonLink variant="primary" icon={<HomeIcon />} href={home}>{wsKnown ? `Go to ${r.wsName} home` : "Go to Production home"}</ButtonLink>
            </EmptyStateActions>
            <EmptyStateActions>
              {wsKnown && r.service && <ButtonLink variant="link" href={serviceHref(r.ws, r.service.id)}>{r.service.shortName} overview</ButtonLink>}
              <ButtonLink variant="link" href={wsHref(wsKnown ? r.ws : DEFAULT_WS, "services")}>All services</ButtonLink>
            </EmptyStateActions>
          </EmptyStateFooter>
        </EmptyState>
      </PageFrame>
    </>
  );
}
