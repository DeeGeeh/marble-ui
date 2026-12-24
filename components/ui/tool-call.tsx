"use client"

import * as React from "react"
import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  ArrowPathIcon,
  CheckIcon,
  ChevronDownIcon,
  WrenchIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline"

const TICK_MS = 100
const GROUP_ICONS = 4

// Rows, not a measured height, so a call can open inside a group that is
// itself still opening.
const panel =
  "grid grid-cols-1 grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-220 ease-out data-instant:duration-0 *:min-h-0 *:overflow-clip data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 not-data-instant:data-ending-style:duration-160 data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0 motion-reduce:transition-opacity"

const swapIn =
  "transition-[opacity,scale,filter] duration-300 ease-out motion-reduce:transition-opacity starting:scale-75 starting:opacity-0 starting:blur-[2px]"

const chevron =
  "size-3.5 shrink-0 stroke-2 transition-[rotate,color] duration-220 ease-out motion-reduce:transition-none"

/** The open state a key press led to, if any. The keyboard skips the motion. */
function useKeyedOpen(open: boolean) {
  const [keyed, setKeyed] = React.useState<boolean>()
  return {
    "data-instant": keyed === open ? "" : undefined,
    // A click from the keyboard has no click count.
    track: (next: boolean, event: Event | React.MouseEvent) =>
      setKeyed("detail" in event && event.detail === 0 ? next : undefined),
  }
}

/** Holds its last open content while the panel closes. */
function Kept({
  open,
  children,
}: {
  open: boolean
  children: React.ReactNode
}) {
  const [kept, setKept] = React.useState(children)
  if (open && kept !== children) setKept(children)
  return <div inert={!open}>{open ? children : kept}</div>
}

function formatDuration(ms: number) {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  return `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`
}

function formatValue(value: unknown) {
  if (typeof value !== "string") return JSON.stringify(value, null, 2)
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

/** Counts while `running`, then keeps the last value. */
function useElapsed(
  running: boolean,
  { startedAt, resume = false }: { startedAt?: number; resume?: boolean } = {}
) {
  const [elapsed, setElapsed] = React.useState<number>()
  const last = React.useRef(0)
  React.useEffect(() => {
    if (!running) return
    const from = startedAt ?? Date.now() - (resume ? last.current : 0)
    const tick = () => {
      last.current = Date.now() - from
      setElapsed(last.current)
    }
    const timer = setInterval(tick, TICK_MS)
    return () => {
      clearInterval(timer)
      tick()
    }
  }, [running, startedAt, resume])
  return elapsed
}

type ToolCallProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The tool, as the agent calls it: "search_web". */
  name: string
  status: "running" | "success" | "error"
  /** What it's doing, in plain words. */
  summary?: React.ReactNode
  icon?: React.ReactNode
  /** Objects and JSON strings are pretty-printed. Leave out to hide. */
  args?: unknown
  /** What the tool returned, shown like `args`. */
  result?: unknown
  /** What went wrong, shown when `status` is "error". */
  error?: React.ReactNode
  /** When it started, in ms since epoch. Defaults to when it first showed as running. */
  startedAt?: number
  /** How long it took, in ms. Defaults to the time measured while running. */
  duration?: number
  /** Adds a Retry button next to the error. */
  onRetry?: () => void
  /** Leave out to have it open by itself when the call fails. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

function ToolCall({
  name,
  status,
  summary,
  icon = <WrenchIcon />,
  args,
  result,
  error,
  startedAt,
  duration,
  onRetry,
  open: openProp,
  defaultOpen,
  onOpenChange,
  className,
  ...props
}: ToolCallProps) {
  const running = status === "running"
  const failed = status === "error"
  const elapsed = useElapsed(running, { startedAt })
  const time = running ? elapsed : (duration ?? elapsed)
  // Undefined until someone opens or closes it by hand.
  const [toggled, setToggled] = React.useState(defaultOpen)
  const hasBody =
    args !== undefined || result !== undefined || (failed && Boolean(error))
  const open = hasBody && (openProp ?? toggled ?? failed)
  const { track, ...instant } = useKeyedOpen(open)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  return (
    <CollapsiblePrimitive.Root
      data-slot="tool-call"
      data-status={status}
      data-raised={running || failed || open ? "" : undefined}
      open={open}
      onOpenChange={(next, { event }) => {
        track(next, event)
        setToggled(next)
        onOpenChange?.(next)
      }}
      disabled={!hasBody}
      className={cn(
        // Raised while it needs watching, pressed flat once it's done.
        "relative isolate w-full rounded-lg bg-muted text-sm shadow-well before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:bg-card before:opacity-0 before:shadow-slab before:transition-opacity before:duration-300 before:ease-out data-raised:before:opacity-100",
        className
      )}
      {...props}
    >
      <CollapsiblePrimitive.Trigger
        ref={triggerRef}
        className="group/tool-call flex min-h-10 w-full items-center gap-2 rounded-[inherit] px-3 py-2 text-left transition-colors duration-150 outline-none not-data-disabled:cursor-pointer focus-visible:ring-3 focus-visible:ring-ring/50 not-data-disabled:active:bg-foreground/5"
      >
        <span className="shrink-0 text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        <span className="max-w-1/2 shrink-0 truncate font-mono text-[0.8125rem]">
          {name}
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-muted-foreground",
            running
              ? "shimmer motion-reduce:shimmer-none"
              : "transition-colors duration-150 group-not-data-disabled/tool-call:group-hover/tool-call:text-foreground"
          )}
        >
          {summary}
        </span>
        <span
          key={status}
          className={cn(
            "flex shrink-0 items-center text-primary-text [&_svg]:size-4 [&_svg]:stroke-2",
            failed && "gap-1 text-destructive",
            swapIn
          )}
        >
          {running ? (
            <Spinner aria-label="Running" className="size-3.5" />
          ) : failed ? (
            <>
              <XMarkIcon />
              Failed
            </>
          ) : (
            <CheckIcon aria-label="Done" />
          )}
        </span>
        {!failed && time !== undefined && (
          <span className="shrink-0 text-muted-foreground tabular-nums">
            {formatDuration(time)}
          </span>
        )}
        {hasBody && (
          <ChevronDownIcon
            {...instant}
            className={cn(
              chevron,
              "text-muted-foreground group-hover/tool-call:text-foreground group-data-panel-open/tool-call:rotate-180 data-instant:duration-0"
            )}
          />
        )}
      </CollapsiblePrimitive.Trigger>
      <CollapsiblePrimitive.Panel {...instant} className={panel}>
        <Kept open={open}>
          <div className="flex flex-col gap-2 px-3 pt-1 pb-3">
            {failed && error && (
              <div
                role="alert"
                className="flex items-center gap-3 rounded-lg bg-destructive/10 py-2 pr-2 pl-3 text-destructive"
              >
                <span className="min-w-0 flex-1 wrap-anywhere">{error}</span>
                {onRetry && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={(event) => {
                      // This button is about to go; stay on the call.
                      triggerRef.current?.focus({ preventScroll: true })
                      track(false, event)
                      onRetry()
                    }}
                  >
                    <ArrowPathIcon data-icon="inline-start" />
                    Retry
                  </Button>
                )}
              </div>
            )}
            {args !== undefined && <Value label="Arguments" value={args} />}
            {result !== undefined ? (
              <Value label="Result" value={result} />
            ) : (
              running && <Skeleton className="h-9 rounded-xl" />
            )}
          </div>
        </Kept>
      </CollapsiblePrimitive.Panel>
    </CollapsiblePrimitive.Root>
  )
}

function Value({ label, value }: { label: string; value: unknown }) {
  const text = formatValue(value)
  return (
    <CodeBlock size="sm">
      <CodeBlockHeader>
        <CodeBlockTitle>{label}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={text} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap className="max-h-56">
        <span>
          {/* Keys step back so the values stand out. */}
          {text.split(/("(?:[^"\\]|\\.)*":)/).map((part, i) =>
            i % 2 ? (
              <span key={i} className="text-muted-foreground">
                {part}
              </span>
            ) : (
              part
            )
          )}
        </span>
      </CodeBlockContent>
    </CodeBlock>
  )
}

/** Several calls under one line. Open while they run, folded once they're done. */
function ToolCallGroup({
  calls,
  running: runningProp,
  label,
  duration,
  open: openProp,
  defaultOpen,
  onOpenChange,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  calls: (Omit<ToolCallProps, "id"> & { id: string })[]
  /** Defaults to whether any call is running. Pass it to stay open between calls. */
  running?: boolean
  /** Shown once they're done. Defaults to "Used 3 tools". */
  label?: React.ReactNode
  /** Total time in ms. Defaults to the time measured while running. */
  duration?: number
  /** Leave out to have it open while running and fold when done. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const running = runningProp ?? calls.some((c) => c.status === "running")
  const failed = calls.filter((c) => c.status === "error").length
  const stuck = calls.at(-1)?.status === "error"
  const elapsed = useElapsed(running, { resume: true })
  const time = running ? elapsed : (duration ?? elapsed)
  const [toggled, setToggled] = React.useState(defaultOpen)
  const open = openProp ?? toggled ?? (running || stuck)
  const { track, ...instant } = useKeyedOpen(open)

  return (
    <CollapsiblePrimitive.Root
      data-slot="tool-call-group"
      open={open}
      onOpenChange={(next, { event }) => {
        track(next, event)
        setToggled(next)
        onOpenChange?.(next)
      }}
      className={cn("w-full text-sm", className)}
      {...props}
    >
      <CollapsiblePrimitive.Trigger className="group/tool-calls flex max-w-full cursor-pointer items-center gap-2 rounded-md text-left text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <span aria-hidden="true" className="flex shrink-0 -space-x-1">
          {calls.slice(0, GROUP_ICONS).map(({ id, icon }) => (
            <span
              key={id}
              className={cn(
                "flex size-6 items-center justify-center rounded-md bg-card shadow-chip [&_svg]:size-3.5",
                swapIn
              )}
            >
              {icon ?? <WrenchIcon />}
            </span>
          ))}
        </span>
        <span
          key={String(running)}
          className={cn(
            "truncate",
            swapIn,
            "starting:scale-100",
            running
              ? "shimmer motion-reduce:shimmer-none"
              : "font-medium text-foreground"
          )}
        >
          {running
            ? "Using tools"
            : (label ??
              `Used ${calls.length} ${calls.length === 1 ? "tool" : "tools"}`)}
        </span>
        {failed > 0 && (
          <span className="shrink-0 text-destructive">{failed} failed</span>
        )}
        {time !== undefined && (
          <span className="shrink-0 tabular-nums">{formatDuration(time)}</span>
        )}
        <ChevronDownIcon
          {...instant}
          className={cn(
            chevron,
            "group-data-panel-open/tool-calls:rotate-180 data-instant:duration-0"
          )}
        />
      </CollapsiblePrimitive.Trigger>
      {/* Stays rendered while folded: calls remember how long they took, don't
          replay their entrance, and the browser's page search can find them. */}
      <CollapsiblePrimitive.Panel
        hiddenUntilFound
        {...instant}
        className={panel}
      >
        {/* Padding leaves room for the shadows, which would be clipped. */}
        <div className="-mx-4 -mb-4 px-4">
          <div className="flex flex-col gap-2 pt-2.5 pb-4">
            {calls.map((call) => (
              <ToolCall
                key={call.id}
                {...call}
                onOpenChange={(next) => {
                  // Someone is reading, so don't fold it away when it's done.
                  setToggled(true)
                  call.onOpenChange?.(next)
                }}
                className={cn(
                  "transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-opacity starting:-translate-y-1 starting:opacity-0",
                  call.className
                )}
              />
            ))}
          </div>
        </div>
      </CollapsiblePrimitive.Panel>
    </CollapsiblePrimitive.Root>
  )
}

export { ToolCall, ToolCallGroup }
