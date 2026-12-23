"use client";

import { useEffect, useState } from "react";

export const DATA_SETS = [
  { id: "demo", name: "Demo data" },
  { id: "stress", name: "Worst case" },
  { id: "empty", name: "Empty" },
  { id: "one", name: "One" },
] as const;
export type DataSetId = (typeof DATA_SETS)[number]["id"];
export const DATA_COOKIE = "hcc-pf-data";
const EVENT = "hcc-demo-data";

export const DATA_ENABLED = process.env.NODE_ENV === "development";

const read = (): DataSetId => {
  if (!DATA_ENABLED) return "demo";
  const v = document.cookie.split("; ").find((c) => c.startsWith(`${DATA_COOKIE}=`))?.split("=")[1];
  return DATA_SETS.some((d) => d.id === v) ? (v as DataSetId) : "demo";
};

export function setDemoData(id: DataSetId) {
  document.cookie = `${DATA_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(EVENT));
}

export function useDemoData(): DataSetId {
  const [id, setId] = useState<DataSetId>("demo");
  useEffect(() => {
    const on = () => setId(read());
    on();
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return id;
}

export const STRESS = {
  fqdn: "ip-10-241-118-207.eu-central-1.compute.internal.northwind-industries-holdings.example.com",
  ipv6: "2001:0db8:85a3:0000:0000:8a2e:0370:7334",
  role: "Kundenplattform Zentraleuropa – Produktionsumgebung (schreibgeschützt)",
  os: "Red Hat Enterprise Linux 9.4 for ARM 64 – Extended Update Support",
  seen: "1 year, 11 months ago",
  count: 12_847,
} as const;
