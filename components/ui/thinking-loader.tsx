"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import { useInterval } from "usehooks-ts"
import { cn } from "@/lib/utils"

import { Spinner } from "@/components/ui/spinner"

const roll = {
  initial: { opacity: 0, y: "70%", filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: "-70%", filter: "blur(4px)" },
  transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] },
} as const

const thinkingLoaderVariants = cva(
  "inline-flex max-w-full items-center text-muted-foreground",
  {
    variants: {
      variant: {
        pill: "rim relative rounded-full bg-card shadow-slab",
        plain: "",
      },
      size: { sm: "gap-1.5 text-xs", md: "gap-2 text-sm" },
    },
    compoundVariants: [
      { variant: "pill", size: "sm", className: "h-7 pr-1 pl-2.5" },
      { variant: "pill", size: "md", className: "h-8 pr-1.5 pl-3" },
    ],
    defaultVariants: { variant: "pill", size: "md" },
  }
)

function thoughtFor(seconds?: number) {
  if (seconds === undefined) return "Thought it through"
  const whole = Math.max(1, Math.round(seconds))
  if (whole < 60) return `Thought for ${whole}s`
  return `Thought for ${Math.floor(whole / 60)}m ${whole % 60}s`
}

/** Seconds from first being busy to being done. Unknown if it never was. */
function useSecondsTaken(done: boolean) {
  const [seconds, setSeconds] = React.useState<number>()
  React.useLayoutEffect(() => {
    if (done) return
    const from = performance.now()
    return () => setSeconds((performance.now() - from) / 1000)
  }, [done])
  return seconds
}

function ThinkingLoader({
  phases,
  phase,
  interval = 2200,
  loop = false,
  done = false,
  doneLabel = thoughtFor,
  variant,
  size,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> &
  VariantProps<typeof thinkingLoaderVariants> & {
    /** What it's doing, in order. */
    phases: string[]
    /** Index of the current phase. Leave out to move on every `interval`. */
    phase?: number
    /** Time per phase, in ms. */
    interval?: number
    /** Start over after the last phase, instead of staying on it. */
    loop?: boolean
    done?: boolean
    /** Gets the seconds it took, or undefined if it was done from the start. */
    doneLabel?: string | ((seconds?: number) => string)
  }) {
  const [tick, setTick] = React.useState(0)
  const last = phases.length - 1
  const index = phase ?? (loop ? tick % phases.length : Math.min(tick, last))
  const waiting = phase === undefined && !done && (loop || tick < last)
  useInterval(() => setTick(tick + 1), waiting ? interval : null)

  const seconds = useSecondsTaken(done)
  const label = !done
    ? phases[index]
    : typeof doneLabel === "string"
      ? doneLabel
      : doneLabel(seconds)

  const [width, setWidth] = React.useState<number>()
  const measure = React.useCallback((node: HTMLElement | null) => {
    if (!node) return
    const observer = new ResizeObserver(() => setWidth(node.offsetWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-slot="thinking-loader"
        data-done={done ? "" : undefined}
        role="status"
        className={cn(thinkingLoaderVariants({ variant, size }), className)}
        {...props}
      >
        <span className="sr-only">{label}</span>
        <span
          key={String(done)}
          aria-hidden="true"
          className="flex size-3.5 shrink-0 items-center justify-center text-primary-text transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-opacity starting:scale-75 starting:opacity-0"
        >
          {done ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-full"
            >
              <motion.path
                d="m4.5 12.75 6 6 9-13.5"
                // Drawn already if it was done from the start.
                initial={seconds !== undefined && { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.32, ease: "easeOut", delay: 0.08 }}
              />
            </svg>
          ) : (
            <Spinner />
          )}
        </span>
        {/* The labels share one cell, so one rolls out as the next rolls in. The
            edge fades over their padding, and over the text if it is too long. */}
        <span
          aria-hidden="true"
          style={{ width }}
          className="grid min-w-0 justify-items-start overflow-x-clip mask-r-from-[calc(100%-0.5rem)] whitespace-nowrap transition-[width] duration-240 ease-out *:col-start-1 *:row-start-1 motion-reduce:transition-none"
        >
          <AnimatePresence initial={false}>
            <motion.span
              key={done ? "done" : index}
              ref={measure}
              className="w-max pr-2"
              {...roll}
            >
              <span className={cn(!done && "shimmer")}>{label}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
    </MotionConfig>
  )
}

export { ThinkingLoader }
