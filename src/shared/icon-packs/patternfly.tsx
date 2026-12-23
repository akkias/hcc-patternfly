"use client";

import type { IconPack } from "./index";
import AngleDoubleLeftIcon from "@patternfly/react-icons/dist/esm/icons/angle-double-left-icon";
import AngleDoubleRightIcon from "@patternfly/react-icons/dist/esm/icons/angle-double-right-icon";
import AngleDownIcon from "@patternfly/react-icons/dist/esm/icons/angle-down-icon";
import AngleLeftIcon from "@patternfly/react-icons/dist/esm/icons/angle-left-icon";
import AngleRightIcon from "@patternfly/react-icons/dist/esm/icons/angle-right-icon";
import AngleUpIcon from "@patternfly/react-icons/dist/esm/icons/angle-up-icon";
import ArchiveIcon from "@patternfly/react-icons/dist/esm/icons/archive-icon";
import ArrowDownIcon from "@patternfly/react-icons/dist/esm/icons/arrow-down-icon";
import ArrowLeftIcon from "@patternfly/react-icons/dist/esm/icons/arrow-left-icon";
import ArrowRightIcon from "@patternfly/react-icons/dist/esm/icons/arrow-right-icon";
import ArrowUpIcon from "@patternfly/react-icons/dist/esm/icons/arrow-up-icon";
import AtIcon from "@patternfly/react-icons/dist/esm/icons/at-icon";
import BarsIcon from "@patternfly/react-icons/dist/esm/icons/bars-icon";
import BellIcon from "@patternfly/react-icons/dist/esm/icons/bell-icon";
import BoltIcon from "@patternfly/react-icons/dist/esm/icons/bolt-icon";
import BookIcon from "@patternfly/react-icons/dist/esm/icons/book-icon";
import BookOpenIcon from "@patternfly/react-icons/dist/esm/icons/book-open-icon";
import BoxIcon from "@patternfly/react-icons/dist/esm/icons/box-icon";
import BroadcastTowerIcon from "@patternfly/react-icons/dist/esm/icons/broadcast-tower-icon";
import BugIcon from "@patternfly/react-icons/dist/esm/icons/bug-icon";
import BuildingIcon from "@patternfly/react-icons/dist/esm/icons/building-icon";
import CalendarAltIcon from "@patternfly/react-icons/dist/esm/icons/calendar-alt-icon";
import CalendarCheckIcon from "@patternfly/react-icons/dist/esm/icons/calendar-check-icon";
import CalendarDayIcon from "@patternfly/react-icons/dist/esm/icons/calendar-day-icon";
import CertificateIcon from "@patternfly/react-icons/dist/esm/icons/certificate-icon";
import ChartBarIcon from "@patternfly/react-icons/dist/esm/icons/chart-bar-icon";
import ChartLineIcon from "@patternfly/react-icons/dist/esm/icons/chart-line-icon";
import ChartPieIcon from "@patternfly/react-icons/dist/esm/icons/chart-pie-icon";
import CheckIcon from "@patternfly/react-icons/dist/esm/icons/check-icon";
import CheckCircleIcon from "@patternfly/react-icons/dist/esm/icons/check-circle-icon";
import CheckDoubleIcon from "@patternfly/react-icons/dist/esm/icons/check-double-icon";
import CircleIcon from "@patternfly/react-icons/dist/esm/icons/circle-icon";
import CodeIcon from "@patternfly/react-icons/dist/esm/icons/code-icon";
import CogIcon from "@patternfly/react-icons/dist/esm/icons/cog-icon";
import ColumnsIcon from "@patternfly/react-icons/dist/esm/icons/columns-icon";
import CommentIcon from "@patternfly/react-icons/dist/esm/icons/comment-icon";
import CopyIcon from "@patternfly/react-icons/dist/esm/icons/copy-icon";
import CrosshairsIcon from "@patternfly/react-icons/dist/esm/icons/crosshairs-icon";
import CubeIcon from "@patternfly/react-icons/dist/esm/icons/cube-icon";
import DatabaseIcon from "@patternfly/react-icons/dist/esm/icons/database-icon";
import DesktopIcon from "@patternfly/react-icons/dist/esm/icons/desktop-icon";
import DownloadIcon from "@patternfly/react-icons/dist/esm/icons/download-icon";
import EllipsisHIcon from "@patternfly/react-icons/dist/esm/icons/ellipsis-h-icon";
import EnvelopeIcon from "@patternfly/react-icons/dist/esm/icons/envelope-icon";
import ExclamationCircleIcon from "@patternfly/react-icons/dist/esm/icons/exclamation-circle-icon";
import ExclamationTriangleIcon from "@patternfly/react-icons/dist/esm/icons/exclamation-triangle-icon";
import ExpandIcon from "@patternfly/react-icons/dist/esm/icons/expand-icon";
import ExternalLinkAltIcon from "@patternfly/react-icons/dist/esm/icons/external-link-alt-icon";
import EyeIcon from "@patternfly/react-icons/dist/esm/icons/eye-icon";
import FileAltIcon from "@patternfly/react-icons/dist/esm/icons/file-alt-icon";
import FilterIcon from "@patternfly/react-icons/dist/esm/icons/filter-icon";
import GlobeIcon from "@patternfly/react-icons/dist/esm/icons/globe-icon";
import HashtagIcon from "@patternfly/react-icons/dist/esm/icons/hashtag-icon";
import HeartbeatIcon from "@patternfly/react-icons/dist/esm/icons/heartbeat-icon";
import HistoryIcon from "@patternfly/react-icons/dist/esm/icons/history-icon";
import HomeIcon from "@patternfly/react-icons/dist/esm/icons/home-icon";
import HourglassHalfIcon from "@patternfly/react-icons/dist/esm/icons/hourglass-half-icon";
import ImageIcon from "@patternfly/react-icons/dist/esm/icons/image-icon";
import InboxIcon from "@patternfly/react-icons/dist/esm/icons/inbox-icon";
import InfoCircleIcon from "@patternfly/react-icons/dist/esm/icons/info-circle-icon";
import KeyIcon from "@patternfly/react-icons/dist/esm/icons/key-icon";
import KeyboardIcon from "@patternfly/react-icons/dist/esm/icons/keyboard-icon";
import LayerGroupIcon from "@patternfly/react-icons/dist/esm/icons/layer-group-icon";
import LevelDownAltIcon from "@patternfly/react-icons/dist/esm/icons/level-down-alt-icon";
import LightbulbIcon from "@patternfly/react-icons/dist/esm/icons/lightbulb-icon";
import LinkIcon from "@patternfly/react-icons/dist/esm/icons/link-icon";
import ListIcon from "@patternfly/react-icons/dist/esm/icons/list-icon";
import LockIcon from "@patternfly/react-icons/dist/esm/icons/lock-icon";
import MagicIcon from "@patternfly/react-icons/dist/esm/icons/magic-icon";
import MicrochipIcon from "@patternfly/react-icons/dist/esm/icons/microchip-icon";
import MinusIcon from "@patternfly/react-icons/dist/esm/icons/minus-icon";
import MoonIcon from "@patternfly/react-icons/dist/esm/icons/moon-icon";
import MusicIcon from "@patternfly/react-icons/dist/esm/icons/music-icon";
import NetworkWiredIcon from "@patternfly/react-icons/dist/esm/icons/network-wired-icon";
import OutlinedClockIcon from "@patternfly/react-icons/dist/esm/icons/outlined-clock-icon";
import OutlinedQuestionCircleIcon from "@patternfly/react-icons/dist/esm/icons/outlined-question-circle-icon";
import OutlinedStarIcon from "@patternfly/react-icons/dist/esm/icons/outlined-star-icon";
import PaletteIcon from "@patternfly/react-icons/dist/esm/icons/palette-icon";
import PencilAltIcon from "@patternfly/react-icons/dist/esm/icons/pencil-alt-icon";
import PaperPlaneIcon from "@patternfly/react-icons/dist/esm/icons/paper-plane-icon";
import PaperclipIcon from "@patternfly/react-icons/dist/esm/icons/paperclip-icon";
import PauseIcon from "@patternfly/react-icons/dist/esm/icons/pause-icon";
import PlayIcon from "@patternfly/react-icons/dist/esm/icons/play-icon";
import PlusIcon from "@patternfly/react-icons/dist/esm/icons/plus-icon";
import RedoIcon from "@patternfly/react-icons/dist/esm/icons/redo-icon";
import RedoAltIcon from "@patternfly/react-icons/dist/esm/icons/redo-alt-icon";
import ReplyIcon from "@patternfly/react-icons/dist/esm/icons/reply-icon";
import RocketIcon from "@patternfly/react-icons/dist/esm/icons/rocket-icon";
import RouteIcon from "@patternfly/react-icons/dist/esm/icons/route-icon";
import SearchIcon from "@patternfly/react-icons/dist/esm/icons/search-icon";
import SearchPlusIcon from "@patternfly/react-icons/dist/esm/icons/search-plus-icon";
import SecurityIcon from "@patternfly/react-icons/dist/esm/icons/security-icon";
import ServerIcon from "@patternfly/react-icons/dist/esm/icons/server-icon";
import ShieldAltIcon from "@patternfly/react-icons/dist/esm/icons/shield-alt-icon";
import SignOutAltIcon from "@patternfly/react-icons/dist/esm/icons/sign-out-alt-icon";
import SortIcon from "@patternfly/react-icons/dist/esm/icons/sort-icon";
import SpinnerIcon from "@patternfly/react-icons/dist/esm/icons/spinner-icon";
import SquareIcon from "@patternfly/react-icons/dist/esm/icons/square-icon";
import StarIcon from "@patternfly/react-icons/dist/esm/icons/star-icon";
import StopwatchIcon from "@patternfly/react-icons/dist/esm/icons/stopwatch-icon";
import SunIcon from "@patternfly/react-icons/dist/esm/icons/sun-icon";
import TachometerAltIcon from "@patternfly/react-icons/dist/esm/icons/tachometer-alt-icon";
import TasksIcon from "@patternfly/react-icons/dist/esm/icons/tasks-icon";
import TerminalIcon from "@patternfly/react-icons/dist/esm/icons/terminal-icon";
import TextHeightIcon from "@patternfly/react-icons/dist/esm/icons/text-height-icon";
import ThIcon from "@patternfly/react-icons/dist/esm/icons/th-icon";
import ThLargeIcon from "@patternfly/react-icons/dist/esm/icons/th-large-icon";
import ThumbtackIcon from "@patternfly/react-icons/dist/esm/icons/thumbtack-icon";
import TimesIcon from "@patternfly/react-icons/dist/esm/icons/times-icon";
import TimesCircleIcon from "@patternfly/react-icons/dist/esm/icons/times-circle-icon";
import TrashIcon from "@patternfly/react-icons/dist/esm/icons/trash-icon";
import UndoIcon from "@patternfly/react-icons/dist/esm/icons/undo-icon";
import UserIcon from "@patternfly/react-icons/dist/esm/icons/user-icon";
import UserCircleIcon from "@patternfly/react-icons/dist/esm/icons/user-circle-icon";
import UsersIcon from "@patternfly/react-icons/dist/esm/icons/users-icon";
import VideoIcon from "@patternfly/react-icons/dist/esm/icons/video-icon";
import WalletIcon from "@patternfly/react-icons/dist/esm/icons/wallet-icon";
import WrenchIcon from "@patternfly/react-icons/dist/esm/icons/wrench-icon";

export const pack: IconPack = {
  icons: {
    ArrowDown: ArrowDownIcon,
    ArrowLeft: ArrowLeftIcon,
    ArrowRight: ArrowRightIcon,
    ArrowUp: ArrowUpIcon,
    ArrowUpRight: ExternalLinkAltIcon,
    Bell: BellIcon,
    BookOpen: BookOpenIcon,
    Check: CheckIcon,
    ChevronDown: AngleDownIcon,
    ChevronLeft: AngleLeftIcon,
    ChevronRight: AngleRightIcon,
    ChevronUp: AngleUpIcon,
    ChevronsUpDown: SortIcon,
    CircleAlert: ExclamationCircleIcon,
    CircleCheck: CheckCircleIcon,
    CircleHelp: OutlinedQuestionCircleIcon,
    Clock: OutlinedClockIcon,
    Download: DownloadIcon,
    ExternalLink: ExternalLinkAltIcon,
    History: HistoryIcon,
    House: HomeIcon,
    Info: InfoCircleIcon,
    Keyboard: KeyboardIcon,
    Layers: LayerGroupIcon,
    LayoutGrid: ThLargeIcon,
    LocateFixed: CrosshairsIcon,
    LogOut: SignOutAltIcon,
    Monitor: DesktopIcon,
    Moon: MoonIcon,
    MoreHoriz: EllipsisHIcon,
    PanelLeftIcon: ColumnsIcon,
    RotateCcw: UndoIcon,
    Search: SearchIcon,
    Settings: CogIcon,
    Sparkles: MagicIcon,
    Star: OutlinedStarIcon,
    Sun: SunIcon,
    TriangleAlert: ExclamationTriangleIcon,
    User: UserIcon,
    X: TimesIcon,
    Zap: BoltIcon,
    Activity: HeartbeatIcon,
    Box: CubeIcon,
    Calendar: CalendarAltIcon,
    ChartColumn: ChartBarIcon,
    Code: CodeIcon,
    Cpu: MicrochipIcon,
    Database: DatabaseIcon,
    FileText: FileAltIcon,
    KeyRound: KeyIcon,
    Network: NetworkWiredIcon,
    NotebookText: BookIcon,
    Package: BoxIcon,
    Radio: BroadcastTowerIcon,
    Server: ServerIcon,
    Shield: ShieldAltIcon,
    CalendarClock: CalendarDayIcon,
    BadgeCheck: CertificateIcon,
    Bug: BugIcon,
    ShieldAlert: SecurityIcon,
    Users: UsersIcon,
    Wallet: WalletIcon,
    Wrench: WrenchIcon,
    Pin: ThumbtackIcon,
    PinSlash: ThumbtackIcon,
    Filter: FilterIcon,
    Terminal: TerminalIcon,
    Play: PlayIcon,
    Pause: PauseIcon,
    Refresh: RedoIcon,
    LinkIcon: LinkIcon,
    Copy: CopyIcon,
    Plus: PlusIcon,
    Minus: MinusIcon,
    Mail: EnvelopeIcon,
    Archive: ArchiveIcon,
    Timer: StopwatchIcon,
    Eye: EyeIcon,
    ChatBubble: CommentIcon,
    SendDiagonal: PaperPlaneIcon,
    Lock: LockIcon,
    Dashboard: TachometerAltIcon,
    ShieldCheck: ShieldAltIcon,
    TaskList: TasksIcon,
    Menu: BarsIcon,
    Expand: ExpandIcon,
    DoubleCheck: CheckDoubleIcon,
    Hourglass: HourglassHalfIcon,
    Trash: TrashIcon,
    Alarm: BellIcon,
    BellNotification: BellIcon,
    Globe: GlobeIcon,
    Building: BuildingIcon,
    LightBulb: LightbulbIcon,
    MagicWand: MagicIcon,
    DotsGrid3x3: ThIcon,
    Reports: ChartPieIcon,
    GraphUp: ChartLineIcon,
    PageSearch: SearchPlusIcon,
    CalendarCheck: CalendarCheckIcon,
    SidebarExpand: AngleDoubleRightIcon,
    SidebarCollapse: AngleDoubleLeftIcon,
    List: ListIcon,
    Rocket: RocketIcon,
    Circle: CircleIcon,
    TextSize: TextHeightIcon,
    AtSign: AtIcon,
    Hashtag: HashtagIcon,
    MediaImage: ImageIcon,
    Music2Icon: MusicIcon,
    PaperclipIcon: PaperclipIcon,
    VideoIcon: VideoIcon,
    CornerDownLeftIcon: LevelDownAltIcon,
    Square: SquareIcon,
    Reply: ReplyIcon,
    PathArrow: RouteIcon,
    ProfileCircle: UserCircleIcon,
    MailIn: InboxIcon,
    Repeat: RedoAltIcon,
    Community: UsersIcon,
    FastArrowRight: AngleDoubleRightIcon,
    XmarkCircle: TimesCircleIcon,
    Palette: PaletteIcon,
    Pencil: PencilAltIcon,
    Loader2Icon: SpinnerIcon,
    StarSolid: StarIcon,
    PinSolid: ThumbtackIcon,
    PlaySolid: PlayIcon,
    CheckCircleSolid: CheckCircleIcon,
    WarningCircleSolid: ExclamationCircleIcon,
    WarningTriangleSolid: ExclamationTriangleIcon,
  },
};
