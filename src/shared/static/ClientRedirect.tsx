"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function ClientRedirect({ to, param }: { to: string; param?: { name: string; fallback: string } }) {
  const router = useRouter();
  useEffect(() => {
    const value = param ? new URLSearchParams(window.location.search).get(param.name) ?? param.fallback : null;
    router.replace(param ? `${to}?${param.name}=${encodeURIComponent(value!)}` : to);
  }, [router, to, param]);
  return null;
}
