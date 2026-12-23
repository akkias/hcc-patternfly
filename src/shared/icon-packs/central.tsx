"use client";

import type { IconPack } from "./index";
import { IconArrowDown as CIconArrowDown } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowDown";
import { IconArrowLeft as CIconArrowLeft } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowLeft";
import { IconArrowRight as CIconArrowRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowRight";
import { IconArrowUp as CIconArrowUp } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowUp";
import { IconArrowUpRight as CIconArrowUpRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowUpRight";
import { IconBell as CIconBell } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBell";
import { IconBook as CIconBook } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBook";
import { IconCheckmark1 as CIconCheckmark1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCheckmark1";
import { IconChevronDownSmall as CIconChevronDownSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronDownSmall";
import { IconChevronLeftSmall as CIconChevronLeftSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronLeftSmall";
import { IconChevronRightSmall as CIconChevronRightSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronRightSmall";
import { IconChevronTopSmall as CIconChevronTopSmall } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronTopSmall";
import { IconChevronGrabberVertical as CIconChevronGrabberVertical } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronGrabberVertical";
import { IconExclamationCircle as CIconExclamationCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconExclamationCircle";
import { IconCircleCheck as CIconCircleCheck } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCircleCheck";
import { IconQuestionmarkCircle as CIconQuestionmarkCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconQuestionmarkCircle";
import { IconClock as CIconClock } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconClock";
import { IconArrowInbox as CIconArrowInbox } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowInbox";
import { IconSquareArrowTopRight as CIconSquareArrowTopRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSquareArrowTopRight";
import { IconHistory as CIconHistory } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHistory";
import { IconHome as CIconHome } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHome";
import { IconCircleInfo as CIconCircleInfo } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCircleInfo";
import { IconKeyboard as CIconKeyboard } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconKeyboard";
import { IconLayersThree as CIconLayersThree } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLayersThree";
import { IconSquareGridCircle as CIconSquareGridCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSquareGridCircle";
import { IconTarget as CIconTarget } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconTarget";
import { IconArrowBoxRight as CIconArrowBoxRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowBoxRight";
import { IconMacbook as CIconMacbook } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMacbook";
import { IconMoon as CIconMoon } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMoon";
import { IconDotGrid1x3Horizontal as CIconDotGrid1x3Horizontal } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconDotGrid1x3Horizontal";
import { IconSidebarSimpleLeftWide as CIconSidebarSimpleLeftWide } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSidebarSimpleLeftWide";
import { IconArrowRotateCounterClockwise as CIconArrowRotateCounterClockwise } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowRotateCounterClockwise";
import { IconMagnifyingGlass as CIconMagnifyingGlass } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMagnifyingGlass";
import { IconSettingsGear2 as CIconSettingsGear2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSettingsGear2";
import { IconSparklesTwo as CIconSparklesTwo } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSparklesTwo";
import { IconStar as CIconStar } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconStar";
import { IconSun as CIconSun } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSun";
import { IconExclamationTriangle as CIconExclamationTriangle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconExclamationTriangle";
import { IconPeople as CIconPeople } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPeople";
import { IconCrossMedium as CIconCrossMedium } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCrossMedium";
import { IconLightning as CIconLightning } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLightning";
import { IconHeartBeat as CIconHeartBeat } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHeartBeat";
import { IconBox as CIconBox } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBox";
import { IconCalendar1 as CIconCalendar1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCalendar1";
import { IconChart1 as CIconChart1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChart1";
import { IconCode as CIconCode } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCode";
import { IconChip as CIconChip } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChip";
import { IconServer1 as CIconServer1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconServer1";
import { IconFileText as CIconFileText } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconFileText";
import { IconKey1 as CIconKey1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconKey1";
import { IconConnectors1 as CIconConnectors1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconConnectors1";
import { IconNotebook as CIconNotebook } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconNotebook";
import { IconPackage as CIconPackage } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPackage";
import { IconRadar1 as CIconRadar1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconRadar1";
import { IconServer as CIconServer } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconServer";
import { IconShield as CIconShield } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconShield";
import { IconCalendarClock as CIconCalendarClock } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCalendarClock";
import { IconFormSeal as CIconFormSeal } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconFormSeal";
import { IconBug as CIconBug } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBug";
import { IconShieldBreak as CIconShieldBreak } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconShieldBreak";
import { IconGroup1 as CIconGroup1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconGroup1";
import { IconWallet1 as CIconWallet1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconWallet1";
import { IconToolbox as CIconToolbox } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconToolbox";
import { IconPin as CIconPin } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPin";
import { IconUnpin as CIconUnpin } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconUnpin";
import { IconFilter1 as CIconFilter1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconFilter1";
import { IconConsole as CIconConsole } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconConsole";
import { IconPlay as CIconPlay } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPlay";
import { IconPause as CIconPause } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPause";
import { IconArrowsRepeat as CIconArrowsRepeat } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowsRepeat";
import { IconChainLink1 as CIconChainLink1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChainLink1";
import { IconSquareBehindSquare1 as CIconSquareBehindSquare1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSquareBehindSquare1";
import { IconPlusMedium as CIconPlusMedium } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPlusMedium";
import { IconMinusMedium as CIconMinusMedium } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMinusMedium";
import { IconEmail1 as CIconEmail1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconEmail1";
import { IconArchive1 as CIconArchive1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArchive1";
import { IconStopwatch as CIconStopwatch } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconStopwatch";
import { IconEyeOpen as CIconEyeOpen } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconEyeOpen";
import { IconBubble2 as CIconBubble2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBubble2";
import { IconPaperPlaneTopRight as CIconPaperPlaneTopRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPaperPlaneTopRight";
import { IconLock as CIconLock } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLock";
import { IconLayoutDashboard as CIconLayoutDashboard } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLayoutDashboard";
import { IconShieldCheck as CIconShieldCheck } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconShieldCheck";
import { IconChecklist as CIconChecklist } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChecklist";
import { IconBarsThree as CIconBarsThree } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBarsThree";
import { IconExpand45 as CIconExpand45 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconExpand45";
import { IconCheckmark2 as CIconCheckmark2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCheckmark2";
import { IconHourglass as CIconHourglass } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHourglass";
import { IconTrashCan as CIconTrashCan } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconTrashCan";
import { IconClockAlert as CIconClockAlert } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconClockAlert";
import { IconBell2 as CIconBell2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBell2";
import { IconGlobe as CIconGlobe } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconGlobe";
import { IconBuildings as CIconBuildings } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBuildings";
import { IconLightBulb as CIconLightBulb } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLightBulb";
import { IconMagicWand as CIconMagicWand } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconMagicWand";
import { IconDotGrid3x3 as CIconDotGrid3x3 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconDotGrid3x3";
import { IconClipboard2 as CIconClipboard2 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconClipboard2";
import { IconTrending1 as CIconTrending1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconTrending1";
import { IconPageSearch as CIconPageSearch } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPageSearch";
import { IconCalendarCheck as CIconCalendarCheck } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCalendarCheck";
import { IconSidebarSimpleLeftSquare as CIconSidebarSimpleLeftSquare } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSidebarSimpleLeftSquare";
import { IconBulletList as CIconBulletList } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconBulletList";
import { IconRocket as CIconRocket } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconRocket";
import { IconCircle as CIconCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCircle";
import { IconTextSize as CIconTextSize } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconTextSize";
import { IconAt as CIconAt } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconAt";
import { IconHashtag as CIconHashtag } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconHashtag";
import { IconImages1 as CIconImages1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconImages1";
import { IconNote1 as CIconNote1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconNote1";
import { IconPaperclip1 as CIconPaperclip1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPaperclip1";
import { IconVideo as CIconVideo } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconVideo";
import { IconArrowCornerDownLeft as CIconArrowCornerDownLeft } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowCornerDownLeft";
import { IconSquarePlaceholder as CIconSquarePlaceholder } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconSquarePlaceholder";
import { IconArrowShareLeft as CIconArrowShareLeft } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconArrowShareLeft";
import { IconDirection1 as CIconDirection1 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconDirection1";
import { IconPeopleCircle as CIconPeopleCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPeopleCircle";
import { IconInboxEmpty as CIconInboxEmpty } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconInboxEmpty";
import { IconRepeat as CIconRepeat } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconRepeat";
import { IconGroup3 as CIconGroup3 } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconGroup3";
import { IconChevronDoubleRight as CIconChevronDoubleRight } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconChevronDoubleRight";
import { IconCircleX as CIconCircleX } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconCircleX";
import { IconColorPalette as CIconColorPalette } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconColorPalette";
import { IconPencil as CIconPencil } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconPencil";
import { IconLoadingCircle as CIconLoadingCircle } from "@central-icons-react/round-outlined-radius-2-stroke-1.5/IconLoadingCircle";

export const pack: IconPack = {
  icons: {
    ArrowDown: CIconArrowDown,
    ArrowLeft: CIconArrowLeft,
    ArrowRight: CIconArrowRight,
    ArrowUp: CIconArrowUp,
    ArrowUpRight: CIconArrowUpRight,
    Bell: CIconBell,
    BookOpen: CIconBook,
    Check: CIconCheckmark1,
    ChevronDown: CIconChevronDownSmall,
    ChevronLeft: CIconChevronLeftSmall,
    ChevronRight: CIconChevronRightSmall,
    ChevronUp: CIconChevronTopSmall,
    ChevronsUpDown: CIconChevronGrabberVertical,
    CircleAlert: CIconExclamationCircle,
    CircleCheck: CIconCircleCheck,
    CircleHelp: CIconQuestionmarkCircle,
    Clock: CIconClock,
    Download: CIconArrowInbox,
    ExternalLink: CIconSquareArrowTopRight,
    History: CIconHistory,
    House: CIconHome,
    Info: CIconCircleInfo,
    Keyboard: CIconKeyboard,
    Layers: CIconLayersThree,
    LayoutGrid: CIconSquareGridCircle,
    LocateFixed: CIconTarget,
    LogOut: CIconArrowBoxRight,
    Monitor: CIconMacbook,
    Moon: CIconMoon,
    MoreHoriz: CIconDotGrid1x3Horizontal,
    PanelLeftIcon: CIconSidebarSimpleLeftWide,
    RotateCcw: CIconArrowRotateCounterClockwise,
    Search: CIconMagnifyingGlass,
    Settings: CIconSettingsGear2,
    Sparkles: CIconSparklesTwo,
    Star: CIconStar,
    Sun: CIconSun,
    TriangleAlert: CIconExclamationTriangle,
    User: CIconPeople,
    X: CIconCrossMedium,
    Zap: CIconLightning,
    Activity: CIconHeartBeat,
    Box: CIconBox,
    Calendar: CIconCalendar1,
    ChartColumn: CIconChart1,
    Code: CIconCode,
    Cpu: CIconChip,
    Database: CIconServer1,
    FileText: CIconFileText,
    KeyRound: CIconKey1,
    Network: CIconConnectors1,
    NotebookText: CIconNotebook,
    Package: CIconPackage,
    Radio: CIconRadar1,
    Server: CIconServer,
    Shield: CIconShield,
    CalendarClock: CIconCalendarClock,
    BadgeCheck: CIconFormSeal,
    Bug: CIconBug,
    ShieldAlert: CIconShieldBreak,
    Users: CIconGroup1,
    Wallet: CIconWallet1,
    Wrench: CIconToolbox,
    Pin: CIconPin,
    PinSlash: CIconUnpin,
    Filter: CIconFilter1,
    Terminal: CIconConsole,
    Play: CIconPlay,
    Pause: CIconPause,
    Refresh: CIconArrowsRepeat,
    LinkIcon: CIconChainLink1,
    Copy: CIconSquareBehindSquare1,
    Plus: CIconPlusMedium,
    Minus: CIconMinusMedium,
    Mail: CIconEmail1,
    Archive: CIconArchive1,
    Timer: CIconStopwatch,
    Eye: CIconEyeOpen,
    ChatBubble: CIconBubble2,
    SendDiagonal: CIconPaperPlaneTopRight,
    Lock: CIconLock,
    Dashboard: CIconLayoutDashboard,
    ShieldCheck: CIconShieldCheck,
    TaskList: CIconChecklist,
    Menu: CIconBarsThree,
    Expand: CIconExpand45,
    DoubleCheck: CIconCheckmark2,
    Hourglass: CIconHourglass,
    Trash: CIconTrashCan,
    Alarm: CIconClockAlert,
    BellNotification: CIconBell2,
    Globe: CIconGlobe,
    Building: CIconBuildings,
    LightBulb: CIconLightBulb,
    MagicWand: CIconMagicWand,
    DotsGrid3x3: CIconDotGrid3x3,
    Reports: CIconClipboard2,
    GraphUp: CIconTrending1,
    PageSearch: CIconPageSearch,
    CalendarCheck: CIconCalendarCheck,
    SidebarExpand: CIconSidebarSimpleLeftSquare,
    SidebarCollapse: CIconSidebarSimpleLeftWide,
    List: CIconBulletList,
    Rocket: CIconRocket,
    Circle: CIconCircle,
    TextSize: CIconTextSize,
    AtSign: CIconAt,
    Hashtag: CIconHashtag,
    MediaImage: CIconImages1,
    Music2Icon: CIconNote1,
    PaperclipIcon: CIconPaperclip1,
    VideoIcon: CIconVideo,
    CornerDownLeftIcon: CIconArrowCornerDownLeft,
    Square: CIconSquarePlaceholder,
    Reply: CIconArrowShareLeft,
    PathArrow: CIconDirection1,
    ProfileCircle: CIconPeopleCircle,
    MailIn: CIconInboxEmpty,
    Repeat: CIconRepeat,
    Community: CIconGroup3,
    FastArrowRight: CIconChevronDoubleRight,
    XmarkCircle: CIconCircleX,
    Palette: CIconColorPalette,
    Pencil: CIconPencil,
    Loader2Icon: CIconLoadingCircle,
    StarSolid: CIconStar,
    PinSolid: CIconPin,
    PlaySolid: CIconPlay,
    CheckCircleSolid: CIconCircleCheck,
    WarningCircleSolid: CIconExclamationCircle,
    WarningTriangleSolid: CIconExclamationTriangle,
  },
};
