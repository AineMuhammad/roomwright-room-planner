import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type Size = "xs" | "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-contrast border-primary shadow-ui-xs hover:bg-primary-hover hover:border-primary-hover",
  secondary: "bg-surface text-text border-border shadow-ui-xs hover:bg-surface-muted hover:border-border-strong",
  ghost: "bg-transparent text-text border-transparent hover:bg-surface-muted",
  subtle: "bg-surface-muted text-text border-transparent hover:bg-surface-sunken",
  danger: "bg-danger text-white border-danger shadow-ui-xs hover:opacity-90",
};

const SIZES: Record<Size, string> = {
  xs: "h-7 px-2 text-xs gap-1 rounded-ui-sm",
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-ui",
  md: "h-9 px-3.5 text-sm gap-2 rounded-ui",
  lg: "h-11 px-5 text-[15px] gap-2 rounded-ui-lg",
};

export function buttonClasses(variant: Variant = "secondary", size: Size = "md", extra = "") {
  return `inline-flex shrink-0 items-center justify-center whitespace-nowrap border font-medium transition-[background-color,border-color,box-shadow,opacity] duration-150 disabled:pointer-events-none disabled:opacity-45 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", className = "", type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClasses(variant, size, className)} {...props} />;
});

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  pressed?: boolean;
  size?: "sm" | "md";
  /** "tool" fills when pressed (active tool); "toggle" uses a soft tint (on/off setting). */
  tone?: "tool" | "toggle";
};

const PRESSED = {
  tool: "aria-pressed:bg-primary aria-pressed:text-primary-contrast aria-pressed:shadow-ui-xs",
  toggle: "aria-pressed:bg-primary-soft aria-pressed:text-primary",
};

/** Square icon-only button; `label` becomes the accessible name and tooltip. */
export function IconButton({ label, pressed, size = "md", tone = "tool", className = "", type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`inline-flex shrink-0 items-center justify-center rounded-ui text-text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-text disabled:pointer-events-none disabled:opacity-35 ${PRESSED[tone]} ${
        size === "sm" ? "size-8" : "size-9"
      } ${className}`}
      {...props}
    />
  );
}
