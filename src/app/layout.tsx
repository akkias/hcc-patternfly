import type { Metadata, Viewport } from "next";
import { APPEARANCE_SCRIPT } from "@shared/appearance";
import { SIDEBAR_PREPAINT } from "@shared/shell/sidebar-prepaint";
import { fontVars } from "@shared/fonts";
import { IconSetProvider } from "@shared/icon-set";
import { DEFAULT_ICON_SET } from "@shared/icon-sets";
import { TooltipProvider } from "@shared/ui/tooltip";
import { BaseLinks } from "@shared/static/BaseLinks";
import "./globals.css";

export const metadata: Metadata = { title: "Hybrid Cloud Console", description: "The console's components on PatternFly" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} /><script dangerouslySetInnerHTML={{ __html: SIDEBAR_PREPAINT }} /></head>
      <body suppressHydrationWarning>
        <IconSetProvider initial={DEFAULT_ICON_SET}><TooltipProvider>{children}</TooltipProvider></IconSetProvider>
        <BaseLinks />
      </body>
    </html>
  );
}
