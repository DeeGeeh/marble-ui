"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const toggleVariants = cva(
  "group/toggle relative mb-(--key-depth) inline-flex h-[calc(var(--h)-var(--key-depth,0px))] items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap text-muted-foreground transition-[translate,scale,box-shadow,background-color,color] duration-150 ease-out outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 in-data-nest:rounded-(--nest-radius) aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_7%)] aria-pressed:text-primary-text aria-pressed:shadow-well dark:aria-invalid:ring-destructive/40 pointer-coarse:after:absolute pointer-coarse:after:-inset-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input key shadow-key [--face:var(--card)] hover:[--face:var(--muted)] active:translate-y-0.5 active:scale-100 active:shadow-key-pressed aria-pressed:translate-y-0.5 aria-pressed:border-transparent",
      },
      size: {
        default:
          "min-w-9 px-2.5 [--h:--spacing(9)] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        sm: "min-w-8 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] [--h:--spacing(8)] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "min-w-11 rounded-xl px-3 [--h:--spacing(11)] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
