"use client";

import "./parts";
import { Fragment, useEffect, useState } from "react";
import {
  Alert, AlertActionCloseButton, AlertActionLink, AlertGroup, DescriptionList, DescriptionListDescription,
  DescriptionListGroup, DescriptionListTerm, Grid, GridItem, Modal, ModalBody, ModalHeader, Title,
} from "@patternfly/react-core";
import { keyParts } from "@shared/Keys";
import { shortcutGroups } from "@shared/shortcuts";
import { toastLife, useResetUndoToast, type ToastLike } from "@shared/toasts";

type Base = ToastLike & { id: number | string };

const VARIANT = { success: "success", danger: "danger", default: "info" } as const;

export function PfToaster<T extends Base>({ subscribe, toast, max = 4 }: {
  subscribe: (fn: (t: T) => void) => () => void;

  toast: (t: ToastLike) => void;
  max?: number;
}) {
  useResetUndoToast(toast);
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => subscribe((t) => setItems((all) => [...all, t].slice(-max))), [subscribe, max]);
  const close = (id: T["id"]) => setItems((all) => all.filter((t) => t.id !== id));
  return (
    <AlertGroup isToast isLiveRegion className="hcc-toasts">
      {items.map((t) => (
        <Alert
          key={t.id}
          variant={VARIANT[t.tone ?? "default"]}
          title={t.title}
          timeout={toastLife(t)}
          onTimeout={() => close(t.id)}
          actionClose={<AlertActionCloseButton title={t.title} onClose={() => close(t.id)} />}
          actionLinks={t.action && <AlertActionLink onClick={() => { t.action!.run(); close(t.id); }}>{t.action.label}</AlertActionLink>}
        >
          {t.body}
        </Alert>
      ))}
    </AlertGroup>
  );
}

export function PfKeys({ keys }: { keys: string | readonly string[] }) {
  const { parts, label } = keyParts(keys);
  return (
    <span className="pfs-keys" aria-label={label}>
      {parts.map((p, i) => <Fragment key={i}>{"key" in p ? <kbd className="pfs-kbd">{p.key}</kbd> : <span className="pfs-keys-join" aria-hidden>{p.join}</span>}</Fragment>)}
    </span>
  );
}

export function PfShortcutsDialog({ open, onOpenChange, ...layout }: { open: boolean; onOpenChange: (o: boolean) => void } & Parameters<typeof shortcutGroups>[0]) {
  const groups = shortcutGroups(layout);
  return (
    <Modal variant="medium" isOpen={open} onClose={() => onOpenChange(false)} aria-labelledby="shortcuts-title" aria-describedby="shortcuts-desc">
      <ModalHeader title="Keyboard shortcuts" labelId="shortcuts-title" description="Single keys work whenever you are not typing in a field." descriptorId="shortcuts-desc" />
      <ModalBody>
        <Grid hasGutter md={6}>
          {groups.map(([title, rows]) => (
            <GridItem key={title}>
              <Title headingLevel="h3" size="md" className="pfs-shortcut-title">{title}</Title>
              <DescriptionList isHorizontal isCompact isFluid horizontalTermWidthModifier={{ default: "12rem" }}>
                {rows.map(([label, keys]) => (
                  <DescriptionListGroup key={label}>
                    <DescriptionListTerm>{label}</DescriptionListTerm>
                    <DescriptionListDescription><PfKeys keys={keys} /></DescriptionListDescription>
                  </DescriptionListGroup>
                ))}
              </DescriptionList>
            </GridItem>
          ))}
        </Grid>
      </ModalBody>
    </Modal>
  );
}
