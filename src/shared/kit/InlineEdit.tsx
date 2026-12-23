"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button, HelperText, HelperTextItem, Spinner, TextArea, TextInput } from "@patternfly/react-core";
import { CheckIcon, PencilAltIcon, RedoIcon } from "@shared/pf/pf-icons";

type Phase = "rest" | "editing" | "saving" | "saved" | "failed";

export function InlineEdit({
  value, onSave, label, variant = "title", placeholder = "Add a value", required = false, maxLength, validate, disabled = false,
}: {

  value: string;

  onSave: (next: string) => Promise<void> | void;

  label: string;

  variant?: "title" | "body";
  placeholder?: string;
  required?: boolean;

  maxLength?: number;

  validate?: (next: string) => string | null;
  disabled?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("rest");
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState<string | null>(null);
  const [failure, setFailure] = useState("");
  const [said, setSaid] = useState("");
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const rest = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const leaving = useRef(false);
  const run = useRef(0);
  const uid = useId();
  const editing = phase === "editing";

  useEffect(() => {
    if (editing) { leaving.current = false; field.current?.focus(); field.current?.select(); }
    else if (refocus.current) { refocus.current = false; rest.current?.focus(); }
  }, [editing]);
  useEffect(() => {
    if (phase !== "saved") return;
    const t = setTimeout(() => setPhase("rest"), 1600);
    return () => clearTimeout(t);
  }, [phase]);

  const check = (text: string) => {
    const t = text.trim();
    if (required && !t) return `${label} is required.`;
    if (maxLength != null && t.length > maxLength) return `Use ${maxLength} characters or fewer. This has ${t.length}.`;
    return validate?.(t) ?? null;
  };

  const start = () => {
    if (disabled || phase === "saving") return;

    if (phase !== "failed") setDraft(value);
    setInvalid(null);
    setPhase("editing");
  };
  const cancel = () => {
    leaving.current = true; refocus.current = true;
    setInvalid(null); setDraft(value); setPhase("rest"); setSaid("Editing cancelled");
  };
  const save = async (text: string) => {
    const next = text.trim();
    const id = ++run.current;
    setDraft(next); setPhase("saving"); setSaid(`Saving ${label.toLowerCase()}`);
    try {
      await onSave(next);
      if (run.current !== id) return;
      setPhase("saved"); setSaid(`${label} saved`);
    } catch (err) {
      if (run.current !== id) return;
      const message = err instanceof Error && err.message ? err.message : "The change was not saved.";
      setFailure(message); setPhase("failed");
      setSaid(`Error. ${label} was not saved. ${message} The previous value is back.`);
    }
  };
  const submit = (fromKeyboard: boolean) => {
    const problem = check(draft);
    if (problem) { setInvalid(problem); return; }
    leaving.current = true; refocus.current = fromKeyboard;
    if (draft.trim() === value) { setInvalid(null); setPhase("rest"); return; }
    void save(draft);
  };

  const onFieldKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cancel(); }
    else if (e.key === "Enter" && !(variant === "body" && e.shiftKey)) { e.preventDefault(); submit(true); }
  };
  const fieldProps = {
    className: "hcc-edit-field",
    value: draft,
    placeholder,
    "aria-label": label,
    validated: invalid ? ("error" as const) : ("default" as const),
    "aria-describedby": `${uid}-msg`,
    onChange: (_e: unknown, v: string) => { setDraft(v); if (invalid) setInvalid(check(v)); },
    onKeyDown: onFieldKey,
    onBlur: () => { if (!leaving.current) submit(false); },
  };

  const shown = phase === "saving" || phase === "saved" ? draft : value;
  const over = maxLength != null && draft.trim().length > maxLength;

  return (
    <div className="hcc-edit" data-variant={variant} data-phase={phase}>
      {editing ? (
        variant === "body" ? <TextArea ref={field} rows={3} resizeOrientation="none" autoResize {...fieldProps} /> : <TextInput ref={field} type="text" {...fieldProps} />
      ) : (
        <button
          ref={rest} type="button" className="hcc-edit-rest" disabled={disabled} aria-busy={phase === "saving" || undefined}
          aria-label={`${label}: ${shown || "empty"}. Edit`}
          onClick={start}
          onKeyDown={(e) => { if (e.key === "F2") { e.preventDefault(); start(); } }}
        >
          <span className="hcc-edit-text" data-empty={!shown || undefined}>{shown || placeholder}</span>
          <span className="hcc-edit-mark" aria-hidden>
            {phase === "saving" ? <Spinner size="md" aria-label="Saving" />
              : phase === "saved" ? <CheckIcon className="hcc-edit-saved" />
              : !disabled ? <PencilAltIcon className="hcc-edit-pencil" /> : null}
          </span>
        </button>
      )}

      <div id={`${uid}-msg`} className="hcc-edit-below">
        {(editing || phase === "failed") && (
          <HelperText className="pf-v6-u-flex-1">
            {editing && invalid && <HelperTextItem variant="error">{invalid}</HelperTextItem>}
            {editing && !invalid && <HelperTextItem>{variant === "body" ? "Enter saves, Shift+Enter adds a line, Escape cancels." : "Enter saves, Escape cancels."}</HelperTextItem>}
            {phase === "failed" && <HelperTextItem variant="error">Not saved, so the previous value is back. {failure}</HelperTextItem>}
          </HelperText>
        )}
        {editing && maxLength != null && (
          <span className="hcc-edit-counter" data-over={over || undefined}>{draft.trim().length}/{maxLength}</span>
        )}
        {phase === "failed" && <Button variant="secondary" size="sm" icon={<RedoIcon />} onClick={() => void save(draft)}>Retry</Button>}
      </div>
      <span role="status" className="pf-v6-screen-reader">{said}</span>
    </div>
  );
}
