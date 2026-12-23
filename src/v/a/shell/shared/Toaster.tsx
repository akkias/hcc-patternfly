"use client";

import { toast, toastBus, type Toast } from "@a/data/os-store";
import { PfToaster } from "@shared/pf/overlays";

const subscribe = (fn: (t: Toast) => void) => toastBus.on(fn);

export function Toaster() {
  return <PfToaster<Toast> subscribe={subscribe} toast={toast} />;
}
