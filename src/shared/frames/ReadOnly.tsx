import { Lock } from "@shared/icons";

export const READ_ONLY_NOTE = "Read-only replica. You can look and plan, not change.";

export const READ_ONLY_REASON = "Not available in a read-only replica";

export function ReadOnlyNote({ name }: { name?: string }) {
  return (
    <div role="note" data-read-only-note className="flex min-h-10 shrink-0 items-center gap-2 border-b bg-muted px-(--page-gutter,1.25rem) py-2 text-sm text-foreground">
      <Lock aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <p className="min-w-0">
        {name && <span className="sr-only">{name}: </span>}
        <span className="font-medium">Read-only replica.</span> You can look and plan, not change.
      </p>
    </div>
  );
}
