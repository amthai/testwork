"use client";

import {
  cloneElement,
  forwardRef,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";
import { Slot as RadixSlot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { useIcons, type IconComponent } from "@/lib/icon-context";
import { cn } from "@/lib/utils";
import { omit } from "@/lib/omit";
import { useShape } from "@/lib/shape-context";
import { useSizeVariant } from "@/lib/size-context";
import { KeyCaps, ariaKeyShortcuts } from "@/lib/key-cap";
import { ButtonGlassSurface } from "@/components/ui/button-glass-surface";

const Slot = RadixSlot.Root;

const buttonVariants = cva(
  [
    // whitespace-nowrap: a label never breaks onto 2 lines. It also makes
    // the label the button's narrowest width, so a tight row moves the
    // button (or overflows) instead of squeezing it.
    "group relative isolate inline-flex items-center justify-center outline-none cursor-pointer select-none whitespace-nowrap",
    "transition-colors duration-80",
    // A loading button is disabled too, but stays at full strength: aria-busy
    // marks it as working, not unavailable.
    "disabled:not-aria-busy:opacity-50 disabled:pointer-events-none",
    "focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]",
  ],
  {
    variants: {
      variant: {
        primary: "text-background",
        secondary: "text-foreground",
        tertiary: "text-foreground",
        ghost: "text-foreground",
        destructive: "text-(--danger-text)",
      },
      size: {
        default: "h-[39px] px-4 type-text gap-1.5",
        large: "h-16 px-5 type-h2 gap-2",
        compact: "h-7 px-3 type-caption gap-1",
        icon: "h-9 w-9 p-0 [&_svg]:h-4 [&_svg]:w-4",
        "icon-compact": "h-7 w-7 p-0 [&_svg]:h-3.5 [&_svg]:w-3.5",
      },
      iconLeft: { true: "" },
      iconRight: { true: "" },
    },
    // An icon sits 4px closer to its edge than text does: 12px default and
    // 8px compact, against the 16px / 12px base padding.
    compoundVariants: [
      { size: "compact", iconLeft: true, className: "pl-2" },
      { size: "default", iconLeft: true, className: "pl-3" },
      { size: "compact", iconRight: true, className: "pr-2" },
      { size: "default", iconRight: true, className: "pr-3" },
    ],
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
);

type ButtonSizeCanonical = "default" | "large" | "compact" | "icon" | "icon-compact";

/** Public size values: the canonical two-size scale plus the pre-sizes-system
 *  aliases, kept so existing call sites keep compiling. Aliases resolve onto
 *  the canonical ladder (sm → compact; md/lg → default). */
type ButtonSize =
  | ButtonSizeCanonical
  | "sm"
  | "md"
  | "lg"
  | "icon-sm"
  | "icon-lg";

const legacySizeAliases: Partial<Record<ButtonSize, ButtonSizeCanonical>> = {
  sm: "compact",
  md: "default",
  lg: "default",
  "icon-sm": "icon-compact",
  "icon-lg": "icon",
};

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<VariantProps<typeof buttonVariants>, "size"> {
  /** Omitted, the button follows the surrounding SizeProvider (default 36px,
   *  compact 28px). Legacy sm/md/lg values still resolve. */
  size?: ButtonSize;
  asChild?: boolean;
  /** Base UI's spelling of `asChild`: the element to render as, with the
   *  button's children as its label. Accepted so code written either way
   *  works, including the shadcn CLI's asChild-to-render rewrite in Base UI
   *  projects. */
  render?: ReactElement;
  /** Accepted for Base UI parity and ignored: the button already knows
   *  whether it renders a native button. */
  nativeButton?: boolean;
  loading?: boolean;
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
  /** A keyboard shortcut shown at the right end as key caps ("⌘↵",
   *  ["Ctrl", "Enter"]), spaced like a trailing icon. Shows only: bind the
   *  keys yourself. */
  shortcut?: string | readonly string[];
  /** Force the visual pressed/held state. Useful when the button drives an
   *  external open piece of UI (a popover, dropdown, etc.) so it reads as
   *  engaged while the menu is showing. */
  active?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      render,
      loading = false,
      leadingIcon: LeadingIcon,
      trailingIcon: TrailingIcon,
      shortcut,
      active = false,
      disabled,
      children,
      style,
      ...rest
    },
    ref
  ) => {
    // nativeButton is accepted for Base UI parity and ignored (see its doc).
    const props = omit(rest, ["nativeButton"]);

    // asChild: the user's element becomes the root, but the button's internal
    // structure (bg layer, content wrapper, spinner, icons) must survive. Slot
    // requires exactly one child, so instead of Slottable we clone the user's
    // element with our internals as its children — the element's own children
    // become the label inside the content wrapper.
    // `render` is the same thing written the Base UI way: its element is the
    // root and the children, when given, are the label (otherwise the
    // element keeps its own).
    const asChildElement =
      render && isValidElement(render)
        ? children === undefined
          ? (render as ReactElement<{ children?: ReactNode }>)
          : cloneElement(render as ReactElement<{ children?: ReactNode }>, undefined, children)
        : asChild && isValidElement(children)
          ? (children as ReactElement<{ children?: ReactNode }>)
          : null;
    const Comp = asChildElement ? Slot : "button";
    const label = asChildElement ? asChildElement.props.children : children;
    // Resolve the size: explicit prop (legacy aliases mapped onto the
    // canonical ladder) > surrounding SizeProvider > default.
    const contextSize = useSizeVariant();
    const resolvedSize: ButtonSizeCanonical = size
      ? legacySizeAliases[size] ?? (size as ButtonSizeCanonical)
      : contextSize === "compact"
        ? "compact"
        : "default";
    const isIconOnly = resolvedSize === "icon" || resolvedSize === "icon-compact";
    const isCompact =
      resolvedSize === "compact" || resolvedSize === "icon-compact";
    const iconSize = isCompact ? 14 : 16;
    const hasShortcut = !isIconOnly && shortcut != null && shortcut.length > 0;
    // The caps sit on the button's own fill: light on a primary button,
    // the usual tint on the others.
    const shortcutCaps = hasShortcut ? (
      // Hidden from assistive tech, so the button's name stays its label:
      // the shortcut reaches it as aria-keyshortcuts instead.
      <KeyCaps aria-hidden keys={shortcut} tone={(variant ?? "primary") === "primary" ? "inverted" : "default"} />
    ) : null;
    const shape = useShape();
    const SpinnerIcon = useIcons().loader;
    // The trigger of an open popup holds the pressed look: the pointer has
    // left it for the popup, so :hover and :active can't. A dialog is not
    // such a popup: it covers its trigger rather than hanging from it.
    const expanded = (props as { "aria-expanded"?: boolean | "true" | "false" })["aria-expanded"];
    const haspopup = (props as { "aria-haspopup"?: unknown })["aria-haspopup"];
    const held =
      active ||
      (!!haspopup && haspopup !== "dialog" && (expanded === true || expanded === "true"));
    const appearance = (variant ?? "primary") === "primary" ? "glass" : "graphite";

    const internals = (
      <>
        {appearance === "glass" ? <ButtonGlassSurface /> : <span aria-hidden data-slot="button-surface" />}
        <span className="relative inline-flex items-center justify-center gap-[inherit]">
          {loading ? (
            <>
              <span className="flex items-center justify-center gap-[inherit] opacity-0">
                {LeadingIcon && !isIconOnly && (
                  <LeadingIcon size={iconSize} strokeWidth={2} />
                )}
                {label}
                {TrailingIcon && !isIconOnly && (
                  <TrailingIcon size={iconSize} strokeWidth={2} />
                )}
                {shortcutCaps}
              </span>
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
                <SpinnerIcon size={iconSize} strokeWidth={1.5} className="motion-safe:animate-spin" />
              </span>
            </>
          ) : isIconOnly ? (
            <span className="[&_svg]:stroke-[1.5] [&_svg]:transition-[stroke-width] [&_svg]:duration-80 group-hover:[&_svg]:stroke-[2]">
              {label}
            </span>
          ) : (
            <>
              {LeadingIcon && (
                <LeadingIcon
                  size={iconSize}
                  strokeWidth={1.5}
                  className="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
                />
              )}
              {/* text-box only applies to block containers, so the trim lives
                  on the label span (a blockified flex item), not the flex root.
                  The button's height is fixed (h-*), so this doesn't change
                  layout — it just centers the cap-to-baseline box optically. */}
              <span className="inline-flex items-center gap-2 [text-box:trim-both_cap_alphabetic] [&>svg]:size-4">{label}</span>
              {TrailingIcon && (
                <TrailingIcon
                  size={iconSize}
                  strokeWidth={1.5}
                  className="transition-[stroke-width] duration-80 group-hover:stroke-[2]"
                />
              )}
              {shortcutCaps}
            </>
          )}
        </span>
      </>
    );

    return (
      <Comp
        ref={ref}
        data-slot="button"
        data-variant={variant ?? "primary"}
        data-appearance={appearance}
        data-pressed={held || undefined}
        className={cn(
          buttonVariants({
            variant,
            size: resolvedSize,
            iconLeft: !isIconOnly && !!LeadingIcon,
            // Key caps at the end take a trailing icon's tighter padding.
            iconRight: !isIconOnly && (!!TrailingIcon || hasShortcut),
          }),
          shape.button,
          className
        )}
        // asChild roots (e.g. an anchor) don't take the disabled attribute —
        // Slot would spread it onto the element as invalid HTML.
        disabled={asChildElement ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        aria-keyshortcuts={hasShortcut ? ariaKeyShortcuts(shortcut) : undefined}
        style={style}
        {...props}
      >
        {asChildElement
          ? cloneElement(asChildElement, undefined, internals)
          : internals}
      </Comp>
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
export type { ButtonProps, ButtonSize };
