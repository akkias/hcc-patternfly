"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "@a/components/icons";
import { Button } from "@shared/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@shared/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { num } from "@a/lib/utils";

export function MoreChips({ label, options }: { label: string; options: { value: string; label: string; count?: number; href: string }[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" data-chip className="text-muted-foreground">
          {label}
          <span className="tabular-nums">{num(options.length)}</span>
          <ChevronDown data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-0">
        <Command>
          <CommandInput placeholder={`Search ${label.replace(/^More /, "")}`} />
          <CommandList>
            <CommandEmpty>No matches</CommandEmpty>
            {options.map((o) => (
              <CommandItem key={o.value} value={o.label} onSelect={() => { setOpen(false); router.replace(o.href, { scroll: false }); }}>
                <span className="flex-1 truncate">{o.label}</span>
                {o.count !== undefined && <span className="text-xs tabular-nums text-muted-foreground">{num(o.count)}</span>}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
