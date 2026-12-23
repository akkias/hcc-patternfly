import {
  Activity, Bell, BookOpen, Box, Calendar, ChartColumn, Code, Cpu, Database, FileText, House, KeyRound, LayoutGrid,
  Network, NotebookText, Package, Radio, Rocket, Server, Settings, Shield, Users, Wallet, Wrench, Zap, type IconType,
} from "@a/components/icons";
import type { IconName } from "@a/data/types";

const MAP: Record<IconName, IconType> = {
  server: Server, cube: Box, flash: Zap, shield: Shield, stats: ChartColumn, key: KeyRound, settings: Settings,
  packages: Package, wallet: Wallet, code: Code, antenna: Radio, database: Database, cpu: Cpu, home: House,
  grid: LayoutGrid, activity: Activity, page: FileText, tools: Wrench, group: Users, network: Network, book: BookOpen,
  journal: NotebookText, calendar: Calendar, bell: Bell, rocket: Rocket,
};

export function Icon({ name, className, ...data }: { name: IconName; className?: string } & { [k: `data-${string}`]: string | boolean | undefined }) {
  const C = MAP[name] ?? FileText;
  return <C className={className} aria-hidden="true" {...data} />;
}
