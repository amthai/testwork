"use client";

// ---------------------------------------------------------------------------
// Shared components look up each icon by the role it
// plays (`useIcons()["chevron-down"]`). That keeps the icon set swappable in
// one place, so an app on another library wraps its tree in IconProvider and
// every shared component follows. Tabler is the default icon library
// this file depends on.
//
// Components read from the map rather than calling `useIcon(name)`: React
// Compiler's lint (`react-hooks/static-components`, on in a fresh Next app)
// takes a component returned by a hook call for one created during render,
// and flags rendering it. A property read from the map is the same lookup
// without the false alarm.
// ---------------------------------------------------------------------------

import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from "react";

import {
  IconAdjustmentsHorizontal,
  IconAlertCircle,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconArrowsDiagonal,
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconBell,
  IconBrain,
  IconBrush,
  IconBulb,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconCircle,
  IconClock,
  IconColorPicker,
  IconCopy,
  IconCornerDownLeft,
  IconCornerDownRight,
  IconDeviceDesktop,
  IconDots,
  IconDotsVertical,
  IconFile,
  IconFilter,
  IconFolder,
  IconGripVertical,
  IconHeart,
  IconHome,
  IconInbox,
  IconInfoCircle,
  IconLayoutSidebar,
  IconLayoutSidebarRight,
  IconLibrary,
  IconLink,
  IconLoader2,
  IconLock,
  IconMail,
  IconMenu2,
  IconMessageCircle,
  IconMinus,
  IconMoon,
  IconPalette,
  IconPencil,
  IconPhoto,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipForward,
  IconPlus,
  IconPoint,
  IconRectangle,
  IconRocket,
  IconRotate,
  IconSearch,
  IconSelector,
  IconSettings,
  IconShield,
  IconSquare,
  IconStar,
  IconSun,
  IconTag,
  IconUser,
  IconUsers,
  IconWorld,
  IconX,
} from "@tabler/icons-react";

// The whole contract an icon has to meet. Components pass `strokeWidth` and
// also animate stroke width through `className` (1.5 → 2 on hover is a
// common cue), so an icon from another library should forward both to its
// `<svg>`. A filled icon set ignores them and simply loses that cue.
export interface IconComponentProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export type IconComponent = ComponentType<IconComponentProps>;

// Names describe the role, not the glyph, so a library whose icon is called
// something else still fills the same slot (`more-horizontal` uses Tabler's
// IconDots).
export type IconName =
  | "chevron-right" | "chevron-down" | "x" | "copy" | "menu" | "dot"
  | "monitor" | "sun" | "moon" | "rectangle-horizontal" | "circle" | "square"
  | "square-library" | "clock" | "star" | "settings"
  | "plus" | "arrow-left" | "arrow-right" | "arrow-up" | "arrow-down"
  | "search" | "loader"
  | "users" | "lock" | "mail" | "bell" | "shield" | "palette"
  | "lightbulb" | "rocket" | "heart" | "paintbrush" | "brain"
  | "globe" | "user"
  | "image" | "link" | "check" | "rotate-ccw"
  | "play" | "pause" | "pipette"
  | "home" | "message-circle" | "inbox"
  | "pencil" | "scaling" | "skip-forward" | "corner-down-right" | "corner-down-left"
  | "panel-left" | "panel-right" | "chevrons-up-down" | "more-horizontal" | "more-vertical" | "calendar" | "folder"
  | "sliders-horizontal" | "info" | "circle-alert" | "file" | "minus"
  | "maximize" | "minimize" | "grip-vertical" | "tag" | "filter";

export const defaultIcons: Record<IconName, IconComponent> = {
  "chevron-right": IconChevronRight,
  "chevron-down": IconChevronDown,
  "pipette": IconColorPicker,
  "x": IconX,
  "copy": IconCopy,
  "menu": IconMenu2,
  "dot": IconPoint,
  "monitor": IconDeviceDesktop,
  "sun": IconSun,
  "moon": IconMoon,
  "rectangle-horizontal": IconRectangle,
  "circle": IconCircle,
  "square": IconSquare,
  "square-library": IconLibrary,
  "clock": IconClock,
  "star": IconStar,
  "settings": IconSettings,
  "plus": IconPlus,
  "arrow-left": IconArrowLeft,
  "arrow-right": IconArrowRight,
  "arrow-up": IconArrowUp,
  "arrow-down": IconArrowDown,
  "search": IconSearch,
  "loader": IconLoader2,
  "users": IconUsers,
  "lock": IconLock,
  "mail": IconMail,
  "bell": IconBell,
  "shield": IconShield,
  "palette": IconPalette,
  "lightbulb": IconBulb,
  "rocket": IconRocket,
  "heart": IconHeart,
  "paintbrush": IconBrush,
  "brain": IconBrain,
  "globe": IconWorld,
  "user": IconUser,
  "image": IconPhoto,
  "link": IconLink,
  "check": IconCheck,
  "rotate-ccw": IconRotate,
  "play": IconPlayerPlay,
  "pause": IconPlayerPause,
  "home": IconHome,
  "message-circle": IconMessageCircle,
  "inbox": IconInbox,
  "pencil": IconPencil,
  "scaling": IconArrowsDiagonal,
  "skip-forward": IconPlayerSkipForward,
  "corner-down-right": IconCornerDownRight,
  "corner-down-left": IconCornerDownLeft,
  "panel-left": IconLayoutSidebar,
  "panel-right": IconLayoutSidebarRight,
  "chevrons-up-down": IconSelector,
  "more-horizontal": IconDots,
  "more-vertical": IconDotsVertical,
  "calendar": IconCalendar,
  "folder": IconFolder,
  "sliders-horizontal": IconAdjustmentsHorizontal,
  "info": IconInfoCircle,
  "circle-alert": IconAlertCircle,
  "file": IconFile,
  "minus": IconMinus,
  "maximize": IconArrowsMaximize,
  "minimize": IconArrowsMinimize,
  "grip-vertical": IconGripVertical,
  tag: IconTag,
  filter: IconFilter,
};

const IconContext = createContext<Record<IconName, IconComponent> | null>(null);

/**
 * Returns a single icon component for the given name.
 * Falls back to the default (Tabler) set if no provider is present, so a
 * component works on its own before any IconProvider is set up.
 *
 * Fine for passing an icon on as a prop. To render it as `<Icon />`, take it
 * from `useIcons()` instead (see the note at the top of this file).
 */
function useIcon(name: IconName): IconComponent {
  const icons = useContext(IconContext);
  return (icons ?? defaultIcons)[name];
}

/**
 * Returns the full icon map.
 * Falls back to the default (Tabler) set if no provider is present.
 */
function useIcons(): Record<IconName, IconComponent> {
  const icons = useContext(IconContext);
  return icons ?? defaultIcons;
}

/**
 * Swap some or all icons for components from another library.
 * Names left out of `icons` keep their default (Tabler) component, so a
 * partial map never leaves a component without an icon.
 *
 * Pass a stable `icons` object (module scope or memoized): an inline object
 * is new on every render and re-renders every component that reads an icon.
 */
function IconProvider({
  children,
  icons,
}: {
  children: ReactNode;
  icons?: Partial<Record<IconName, IconComponent>>;
}) {
  const value = useMemo(() => ({ ...defaultIcons, ...icons }), [icons]);
  return <IconContext.Provider value={value}>{children}</IconContext.Provider>;
}

export { IconProvider, useIcon, useIcons };
