"use client";

import type { ComponentProps } from "react";
import * as I from "@shared/icons";

type P = ComponentProps<"svg">;
const pf = (Icon: I.IconType) =>
  function PfIcon({ className, ...rest }: P) {
    return <Icon width="1em" height="1em" className={["pf-v6-svg", className].filter(Boolean).join(" ")} aria-hidden {...(rest as object)} />;
  };

export const AngleDownIcon = pf(I.ChevronDown);
export const AngleLeftIcon = pf(I.ChevronLeft);
export const AngleRightIcon = pf(I.ChevronRight);
export const ArrowLeftIcon = pf(I.ArrowLeft);
export const ArrowRightIcon = pf(I.ArrowRight);
export const ArrowUpIcon = pf(I.ArrowUp);
export const ArrowUpRightIcon = pf(I.ArrowUpRight);
export const ArrowsAltVIcon = pf(I.ChevronsUpDown);
export const BarsIcon = pf(I.Menu);
export const BellIcon = pf(I.Bell);
export const BookOpenIcon = pf(I.BookOpen);
export const BugIcon = pf(I.Bug);
export const BuildingIcon = pf(I.Building);
export const CalendarCheckIcon = pf(I.CalendarCheck);
export const CheckCircleIcon = pf(I.CheckCircleSolid);
export const CheckIcon = pf(I.Check);
export const ClusterIcon = pf(I.Network);
export const CogIcon = pf(I.Settings);
export const ColumnsIcon = pf(I.Layers);
export const CommentsIcon = pf(I.ChatBubble);
export const DesktopIcon = pf(I.Monitor);
export const EllipsisHIcon = pf(I.MoreHoriz);
export const ExclamationCircleIcon = pf(I.WarningCircleSolid);
export const ExclamationTriangleIcon = pf(I.WarningTriangleSolid);
export const ExternalLinkAltIcon = pf(I.ExternalLink);
export const HomeIcon = pf(I.House);
export const InboxIcon = pf(I.MailIn);
export const InfoCircleIcon = pf(I.Info);
export const KeyIcon = pf(I.KeyRound);
export const KeyboardIcon = pf(I.Keyboard);
export const ListUlIcon = pf(I.List);
export const LockIcon = pf(I.Lock);
export const LongArrowAltDownIcon = pf(I.ArrowDown);
export const LongArrowAltUpIcon = pf(I.ArrowUp);
export const MagicIcon = pf(I.MagicWand);
export const OutlinedQuestionCircleIcon = pf(I.CircleHelp);
export const OutlinedStarIcon = pf(I.Star);
export const PaletteIcon = pf(I.Palette);
export const PencilAltIcon = pf(I.Pencil);
export const PlayCircleIcon = pf(I.Play);
export const PlusIcon = pf(I.Plus);
export const PaperclipIcon = pf(I.PaperclipIcon);
export const SidebarCloseIcon = pf(I.SidebarCollapse);
export const RedoIcon = pf(I.Refresh);
export const RocketIcon = pf(I.Rocket);
export const SearchIcon = pf(I.Search);
export const ServerIcon = pf(I.Server);
export const ShieldAltIcon = pf(I.Shield);
export const SignOutAltIcon = pf(I.LogOut);
export const StarIcon = pf(I.StarSolid);
export const TasksIcon = pf(I.TaskList);
export const ThIcon = pf(I.DotsGrid3x3);
export const ThLargeIcon = pf(I.LayoutGrid);
export const TimesIcon = pf(I.X);
export const UndoIcon = pf(I.RotateCcw);
export const UserIcon = pf(I.User);
export const LayerGroupIcon = pf(I.Layers);
export const WrenchIcon = pf(I.Wrench);
export const RhUiThumbtackFillIcon = pf(I.PinSolid);
export const RhUiThumbtackIcon = pf(I.Pin);

export const ShieldCheckIcon = pf(I.ShieldCheck);
export const ShieldAlertIcon = pf(I.ShieldAlert);
export const NetworkIcon = pf(I.Network);
export const PlayIcon = pf(I.Play);

export const PanelLeftIcon = pf(I.PanelLeftIcon);
