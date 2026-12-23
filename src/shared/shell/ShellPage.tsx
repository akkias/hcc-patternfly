"use client";

import { Suspense } from "react";
import type { Service } from "@a/data/types";
import { ComponentsPage } from "@a/features/check/ComponentsPage";
import { GetStartedPage } from "@a/features/get-started/GetStarted";
import { usePageFocus, ReadOnlyTop } from "./page-frame";
import { HomePage } from "./page-home";
import { InboxPage } from "./page-inbox";
import { NotFoundPage } from "./page-not-found";
import { routePage } from "./page-routes";
import { ServiceOverview } from "./page-service";
import { ServicesPage } from "./page-services";
import { StubPage } from "./StubPage";

export function ShellPage({ path }: { path: string }) {
  usePageFocus(path);
  const { kind, r } = routePage(path);

  if (kind === "not-found") return <NotFoundPage />;
  let page: React.ReactNode;
  switch (kind) {
    case "components": page = <ComponentsPage />; break;
    case "get-started": page = <GetStartedPage />; break;
    case "home": page = <HomePage r={r} />; break;
    case "inbox": page = <Suspense fallback={null}><InboxPage r={r} /></Suspense>; break;
    case "services": page = <ServicesPage r={r} />; break;
    case "service-overview": page = <ServiceOverview r={r as typeof r & { service: Service }} />; break;
    default: page = <StubPage r={r} />;
  }
  return <><ReadOnlyTop r={r} />{page}</>;
}
