import { cn } from "cn"

export function PixelButton({
  className,
  variant = "primary",
  ...props
}: React.ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger" | "ghost"
}) {
  return (
    <button
      type="button"
      className={cn(
        "pixel-btn",
        variant === "secondary" && "pixel-btn-secondary",
        variant === "danger" && "pixel-btn-danger",
        variant === "ghost" && "pixel-btn-ghost",
        className,
      )}
      {...props}
    />
  )
}