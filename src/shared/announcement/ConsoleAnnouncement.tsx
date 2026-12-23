"use client";

import { usePathname } from "next/navigation";
import { AnnouncementBar } from "@shared/kit/AnnouncementBar";
import { CONSOLE_ANNOUNCEMENT as A, setAnnouncement } from "./announcement";

export function ConsoleAnnouncement() {

  const pathname = usePathname() ?? "/";
  const ws = pathname.split("/")[1] || "production";
  const href = `/${ws}/${A.action.path}`;
  return (
    <div className="pfk-announce">
      <AnnouncementBar
        tone="inverted"
        label="Announcement"
        messages={[{ id: A.id, message: A.message, action: pathname === href ? undefined : { label: A.action.label, href } }]}
        onDismiss={(byKeyboard) => {
          setAnnouncement(false);
          if (byKeyboard) document.getElementById("page-title")?.focus();
        }}
      />
    </div>
  );
}
