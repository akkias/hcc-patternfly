import type { ComponentType } from "react";
import { AnsibleLogo } from "@a/components/logos/ansible";
import { OpenshiftLogo } from "@a/components/logos/openshift";
import { RedhatLogo } from "@a/components/logos/redhat";
import type { Service, ServiceId } from "@a/data/types";
import { Icon } from "./icon";

type Data = { [k: `data-${string}`]: string | boolean | undefined };
type LogoProps = { className?: string; title?: string; variant?: "color" | "mono"; mode?: "auto" | "light" | "dark" } & Data;

const LOGOS: Partial<Record<ServiceId, ComponentType<LogoProps>>> = {
  rhel: RedhatLogo,
  openshift: OpenshiftLogo,
  ansible: AnsibleLogo,
};

export function ServiceLogo({ service, className, onTile, ...data }: { service: Service; className?: string;  onTile?: boolean } & Data) {
  const Logo = LOGOS[service.id];
  return Logo ? <Logo title="" mode={onTile ? "light" : "auto"} className={className} {...data} /> : <Icon name={service.icon} className={className} {...data} />;
}
