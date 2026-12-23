"use client";

import { CardLab } from "./CardLab";
import { cardContent } from "./card-content-section";
import type { CheckGroup, CheckSection } from "./ComponentCheck";
import { announcementSection } from "./kit/demos-announcement";
import { bannerSections } from "./kit/demos-banner";
import { buttonGroupSection, foundationSections } from "./kit/demos-base";
import { emptySection, toastSection, type ToastFn } from "./kit/demos-feedback";
import { figureSections } from "./kit/demos-figures";
import { selectionSection } from "./kit/demos-selection";
import { treeSections } from "./kit/demos-tree";
import { kitSections } from "./kit/kit-demo";
import { resizable } from "./resizable-section";
import { formSections } from "./console/FormFields";
import { navigationSections } from "./console/sections";

const by = Object.fromEntries([...kitSections, ...figureSections, ...treeSections, ...bannerSections].map((x) => [x.id, x]));
const states: CheckSection = { id: "card-variations", title: "Card states", note: "The same card with six kinds of content, and how each one looks while it loads, is empty, fails, is restricted or is out of date.", rows: [{ label: "Pick a state", items: <CardLab /> }] };

export function componentGroups(own: { buttons: CheckSection; alerts: CheckSection; drawers: CheckSection; labels: CheckSection[]; elevation: CheckSection; toast: ToastFn }): CheckGroup[] {
  return [
    { id: "foundations", title: "Foundations", sections: [...foundationSections, own.elevation] },
    { id: "actions", title: "Actions and input", sections: [own.buttons, buttonGroupSection, ...formSections, by["inline-edit"]] },
    { id: "feedback", title: "Status and feedback", sections: [...own.labels, own.alerts, announcementSection, toastSection(own.toast), emptySection] },
    { id: "cards", title: "Cards", sections: [by["kit-card"], by["kit-figures"], by["kit-stat"], by["kit-tile"], by["service-card"], by.banners, states] },
    { id: "data", title: "Tables and data", sections: [by["kit-table"], cardContent(), selectionSection, by["tree-table"], by["usage-meter"]] },
    { id: "navigation", title: "Navigation", sections: navigationSections },
    { id: "layout", title: "Page layout", sections: [by["page-header"], by["kit-record"], own.drawers, resizable] },
  ];
}
