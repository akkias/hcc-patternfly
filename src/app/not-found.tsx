import { AppShell } from "@shared/pf/AppShell";
import { NotFoundPage } from "@shared/shell/page-not-found";

export const metadata = { title: "Not found · Hybrid Cloud Console" };

export default function NotFound() {
  return <AppShell><NotFoundPage /></AppShell>;
}
