"use client"

import * as React from "react"
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"
import { cn } from "@/lib/utils"

function Avatar({
  className,
  size = "default",
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg"
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full shadow-chip select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        "[--notch-at:calc(100%-var(--notch)/2+5px)] [--notch:14px] data-[size=lg]:[--notch:18px] data-[size=sm]:[--notch:12px]",
        "[--notch-mask:radial-gradient(circle_at_var(--notch-at)_var(--notch-at),transparent_calc(var(--notch)/2+1px),#000_calc(var(--notch)/2+1.5px))] has-data-[slot=avatar-status]:shadow-none has-data-[slot=avatar-status]:after:mask-(--notch-mask)",
        className
      )}
      {...props}
    />
  )
}

function AvatarStatus({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "role" | "aria-label"> & {
  /** What the icon means, for screen readers. */
  label: string
}) {
  return (
    <span
      role="img"
      aria-label={label}
      data-slot="avatar-status"
      className={cn(
        "absolute -right-[5px] -bottom-[5px] z-raised flex size-(--notch) items-center justify-center stroke-current stroke-[0.7] text-foreground [&>svg]:size-[13px]! [&>svg]:shrink-0 group-data-[size=lg]/avatar:[&>svg]:size-[15px]! group-data-[size=sm]/avatar:[&>svg]:size-3!",
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover group-has-data-[slot=avatar-status]/avatar:mask-(--notch-mask)",
        className
      )}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-has-data-[slot=avatar-status]/avatar:mask-(--notch-mask) group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      {...props}
    />
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarStatus,
  AvatarGroup,
  AvatarGroupCount,
}
