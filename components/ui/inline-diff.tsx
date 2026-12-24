"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { diffWordsWithSpace } from "diff"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import {
  ArrowUturnLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SparklesIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline"

type Segment =
  { text: string } | { index: number; remove: string; insert: string }
type Decision = "accepted" | "rejected" | undefined

type Point = { x: number; y: number }

// How long the mouse must settle on an edit, stay off it, or stall on the way
// to the buttons, before the popup reacts.
const OPEN_MS = 100
const LEAVE_MS = 250
const AIM_MS = 400
const AIM_SLACK = 8
// After a decision, a hand has to travel this far before it means the next edit.
const SETTLE_PX = 24

// Whether `point` is on the way from `from` to `rect`. Position, not speed or
// direction: a slow hand wobbles.
const isOnTheWay = (point: Point, from: Point, rect: DOMRect) =>
  point.x >= Math.min(from.x, rect.left) - AIM_SLACK &&
  point.x <= Math.max(from.x, rect.right) + AIM_SLACK &&
  point.y >= Math.min(from.y, rect.top) - AIM_SLACK &&
  point.y <= Math.max(from.y, rect.bottom) + AIM_SLACK

const HEIGHT = "inline-diff-height"

// Runs `read` with the text laid out as it will be once the words stop moving,
// so the popup and the scroll go there straight away instead of chasing them.
function atRest<T>(root: HTMLElement | null, read: () => T) {
  const moving = (root?.getAnimations({ subtree: true }) ?? []).filter(
    (animation) =>
      animation.id === HEIGHT ||
      (animation instanceof CSSTransition &&
        /font-size|padding|margin/.test(animation.transitionProperty))
  )
  const times = moving.map((animation) => animation.currentTime)
  for (const animation of moving)
    // Just short of the end: reaching it would finish the animation.
    animation.currentTime =
      Number(animation.effect?.getComputedTiming().endTime) - 0.01
  const result = read()
  moving.forEach((animation, i) => {
    animation.currentTime = times[i]
  })
  return result
}

// Lines come and go whole. This keeps the card from jumping with them: it lags
// behind lines that leave and opens over lines that arrive.
function easeHeight(text: HTMLElement, before: number) {
  for (const animation of text.getAnimations())
    if (animation.id === HEIGHT) animation.cancel()
  const after = atRest(text, () => text.offsetHeight)
  if (after === before) return
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const shrinks = after < before
  const heights = [`${before}px`, `${after}px`]
  const ease = shrinks ? "--ease-in-out" : "--ease-out"
  text.animate(
    shrinks
      ? { minHeight: heights }
      : { height: heights, overflow: ["clip", "clip"] },
    {
      id: HEIGHT,
      duration: 460,
      easing: getComputedStyle(text).getPropertyValue(ease) || "ease-out",
    }
  )
}

// A space or one stray word the model happened to keep. Splitting on it would
// turn a single rewrite into confetti.
const isGlue = (text: string) => /^\s*[\p{L}\p{N}]*\s*$/u.test(text)

const splitSpace = (text: string) => {
  const words = text.trim()
  if (!words) return ["", text, ""]
  const at = text.indexOf(words)
  return [text.slice(0, at), words, text.slice(at + words.length)]
}

function toSegments(original: string, suggested: string) {
  const parts = diffWordsWithSpace(original, suggested)
  const segments: Segment[] = []
  let index = 0
  parts.forEach((part, i) => {
    const changed = part.added || part.removed
    const last = segments.at(-1)
    const inChange = last && "index" in last
    const glued = inChange && i < parts.length - 1 && isGlue(part.value)
    if (!changed && !glued) {
      segments.push({ text: part.value })
      return
    }
    const change = inChange ? last : { index: index++, remove: "", insert: "" }
    if (!inChange) segments.push(change)
    if (!part.added) change.remove += part.value
    if (!part.removed) change.insert += part.value
  })
  return segments.flatMap((segment): Segment[] => {
    if ("text" in segment) return [segment]
    // A space on both sides isn't part of the change.
    const [before, remove, after] = splitSpace(segment.remove)
    const [start, insert, end] = splitSpace(segment.insert)
    if (!remove || !insert || before !== start || after !== end)
      return [segment]
    return [{ text: before }, { ...segment, remove, insert }, { text: after }]
  })
}

function describe(remove: string, insert: string) {
  const [from, to] = [remove.trim(), insert.trim()]
  if (!to) return `remove “${from}”`
  if (!from) return `add “${to}”`
  return `replace “${from}” with “${to}”`
}

type InlineDiffProps = Omit<
  React.ComponentProps<"div">,
  "children" | "onChange"
> & {
  /** The text as it is now. */
  original: string
  /** The rewrite to review. Compared with the original word by word. */
  suggested: string
  /** Small line above the text: "Suggested by AI · Make it shorter". */
  label?: React.ReactNode
  /** The text so far, after every decision and undo. Undecided edits keep the original words. */
  onChange?: (text: string) => void
  /** The final text, once every edit is decided. */
  onDone?: (text: string) => void
}

// A new text is a new review.
function InlineDiff(props: InlineDiffProps) {
  return (
    <Review
      key={JSON.stringify([props.original, props.suggested])}
      {...props}
    />
  )
}

function Review({
  original,
  suggested,
  label,
  onChange,
  onDone,
  className,
  onKeyDown,
  ...props
}: InlineDiffProps) {
  const segments = React.useMemo(
    () => toSegments(original, suggested),
    [original, suggested]
  )
  const total = segments.filter((s) => "index" in s).length
  // Each entry is the full set of decisions, so undo is a pop.
  const [history, setHistory] = React.useState<Decision[][]>([
    Array.from<Decision>({ length: total }),
  ])
  const decisions = history[history.length - 1]
  const pending = decisions.flatMap((d, i) => (d ? [] : i))
  const reviewed = pending.length === 0

  // Outlives `mode`, so the popup stays put while it closes. `spot` is where the
  // mouse was: the popup opens there, not halfway along a long edit.
  const [target, setTarget] = React.useState<{
    index: number
    spot?: { line: number; x: number }
    /** Holds a closing popup still while the text reflows under it. */
    frozen?: DOMRect
  }>({ index: -1 })
  // A hovered popup leaves with the mouse, a pinned one waits.
  const [mode, setMode] = React.useState<"closed" | "hover" | "pinned">(
    "closed"
  )
  const open = mode !== "closed" && !decisions[target.index]
  // The keyboard is used all day, so it skips the animation.
  const [instant, setInstant] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const popupRef = React.useRef<HTMLDivElement>(null)
  const textRef = React.useRef<HTMLParagraphElement>(null)
  const undoRef = React.useRef<HTMLButtonElement>(null)
  const changeRefs = React.useRef<(HTMLElement | null)[]>([])
  const mouse = React.useRef<Point>(undefined)
  const aimFrom = React.useRef<Point>(undefined)
  const decidedAt = React.useRef<Point>(undefined)
  const movingFocus = React.useRef(false)
  const intent = React.useRef<{ key: string; timer: number }>(undefined)
  React.useEffect(() => () => clearTimeout(intent.current?.timer), [])

  // Base UI only follows a new anchor object; a function is read once per open.
  const anchor = React.useMemo(
    () => ({
      get contextElement() {
        return rootRef.current ?? undefined
      },
      getBoundingClientRect() {
        const { index, spot, frozen } = target
        if (frozen) return frozen
        const lines = atRest(rootRef.current, () =>
          changeRefs.current[index]?.getClientRects()
        )
        const line = lines?.[spot?.line ?? 0] ?? lines?.[0] ?? new DOMRect()
        return spot
          ? new DOMRect(line.x + spot.x, line.y, 0, line.height)
          : line
      },
    }),
    [target]
  )

  function show(index: number, mode: "hover" | "pinned", at?: Point) {
    if (decisions[index]) return
    cancelIntent()
    setMode(mode)
    if (open && index === target.index) return
    const lines = [...(changeRefs.current[index]?.getClientRects() ?? [])]
    const line = at
      ? lines.findIndex((l) => at.y >= l.top && at.y <= l.bottom)
      : -1
    setTarget({
      index,
      spot: at && line >= 0 ? { line, x: at.x - lines[line].x } : undefined,
    })
    aimFrom.current = at
  }

  function reveal(index: number) {
    atRest(rootRef.current, () =>
      changeRefs.current[index]?.scrollIntoView({ block: "nearest" })
    )
  }

  function cancelIntent() {
    clearTimeout(intent.current?.timer)
    intent.current = undefined
  }

  function trackMouse(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return
    const point = { x: event.clientX, y: event.clientY }
    const last = mouse.current
    // The text moved, not the mouse.
    if (last?.x === point.x && last.y === point.y) return
    mouse.current = point
    const from = decidedAt.current
    if (from && Math.hypot(point.x - from.x, point.y - from.y) < SETTLE_PX)
      return
    decidedAt.current = undefined
    // Dragging selects text.
    if (event.buttons) return cancelIntent()

    const popup = popupRef.current
    const over = event.type === "pointerleave" ? null : (event.target as Node)
    if (open && over && popup?.contains(over)) return cancelIntent()
    const index = changeRefs.current.findIndex(
      (node) => over && node?.contains(over)
    )
    const onEdit = index >= 0 && !decisions[index]
    if (open && index === target.index) {
      aimFrom.current = point
      return cancelIntent()
    }
    if (!onEdit && mode !== "hover") return cancelIntent()

    const aiming =
      open &&
      popup &&
      aimFrom.current &&
      isOnTheWay(point, aimFrom.current, popup.getBoundingClientRect())
    const key = `${onEdit ? index : "leave"}${aiming ? " aiming" : ""}`
    const still =
      !aiming && last && Math.hypot(point.x - last.x, point.y - last.y) < 1.5
    if (intent.current?.key === key && (still || key === "leave")) return
    cancelIntent()
    intent.current = {
      key,
      timer: window.setTimeout(
        () => {
          setInstant(false)
          if (onEdit) show(index, "hover", point)
          else setMode("closed")
        },
        aiming ? AIM_MS : onEdit ? OPEN_MS : LEAVE_MS
      ),
    }
  }

  // The keyboard moves on to the next popup. After a click the popup just
  // leaves, so there is one thing to watch: the words that changed.
  function commit(next: Decision[][], select: number | null, advance: boolean) {
    cancelIntent()
    decidedAt.current = mouse.current
    const frozen = anchor.getBoundingClientRect()
    const height = textRef.current?.offsetHeight ?? 0
    flushSync(() => {
      setHistory(next)
      setMode(advance && select !== null ? "pinned" : "closed")
      setTarget({
        index: select ?? target.index,
        frozen: advance && select !== null ? undefined : frozen,
      })
    })
    const focus = select === null ? undoRef.current : changeRefs.current[select]
    movingFocus.current = true
    focus?.focus({ preventScroll: true })
    movingFocus.current = false
    if (textRef.current) easeHeight(textRef.current, height)
    if (advance && select !== null) reveal(select)

    const current = next[next.length - 1]
    const text = segments
      .map((s) =>
        "text" in s
          ? s.text
          : current[s.index] === "accepted"
            ? s.insert
            : s.remove
      )
      .join("")
    onChange?.(text)
    if (current.every(Boolean)) onDone?.(text)
  }

  function decide(indexes: number[], decision: Decision, advance = false) {
    const next = decisions.map((d, i) => (indexes.includes(i) ? decision : d))
    const left = next.flatMap((d, i) => (d ? [] : i))
    commit(
      [...history, next],
      left.find((i) => i > indexes[0]) ?? left[0] ?? null,
      advance
    )
  }

  function decideByKey(event: KeyboardEvent | React.KeyboardEvent) {
    const key = event.key.toLowerCase()
    if (!open || event.repeat || (key !== "y" && key !== "n")) return
    event.preventDefault()
    setInstant(true)
    decide([target.index], key === "y" ? "accepted" : "rejected", true)
  }

  // Hovering leaves focus elsewhere, but the popup still offers Y and N.
  const onPageKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented) return
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const at = event.target
    const typing =
      at instanceof HTMLElement &&
      (at.isContentEditable || at.matches("input, textarea, select"))
    if (!typing) decideByKey(event)
  })
  React.useEffect(() => {
    if (!open) return
    window.addEventListener("keydown", onPageKeyDown)
    return () => window.removeEventListener("keydown", onPageKeyDown)
  }, [open])

  function undo(advance: boolean) {
    const previous = history[history.length - 2]
    commit(
      history.slice(0, -1),
      previous.findIndex((d, i) => d !== decisions[i]),
      advance
    )
  }

  function step(by: 1 | -1) {
    // After a click the target is the next edit, not yet shown.
    const at = pending.indexOf(target.index) - (target.frozen && by > 0 ? 1 : 0)
    const from = at < 0 && by < 0 ? 0 : at
    const next = pending[(from + by + pending.length) % pending.length]
    show(next, "pinned")
    reveal(next)
  }

  return (
    <div
      ref={rootRef}
      data-slot="inline-diff"
      data-keyboard={instant ? "" : undefined}
      className={cn(
        "group/inline-diff @container/inline-diff rim relative w-full rounded-xl bg-card text-card-foreground shadow-slab",
        className
      )}
      onPointerMove={trackMouse}
      onPointerLeave={trackMouse}
      onPointerDownCapture={() => setInstant(false)}
      onKeyDownCapture={() => setInstant(true)}
      onFocus={(event) => {
        if (!movingFocus.current && event.target.matches(":focus-visible"))
          setInstant(true)
      }}
      onBlur={(event) => {
        const to = event.relatedTarget
        if (
          !event.currentTarget.contains(to) &&
          !popupRef.current?.contains(to)
        )
          setMode("closed")
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.altKey) return
        const key = event.key.toLowerCase()
        if (event.metaKey || event.ctrlKey) {
          if (key !== "z" || event.shiftKey || history.length < 2) return
          event.preventDefault()
          undo(true)
        } else decideByKey(event)
      }}
      {...props}
    >
      <div className="px-4.5 pt-4 pb-5">
        {label && (
          <div className="mb-2.5 flex items-center gap-1.5 text-sm text-muted-foreground [&_svg]:size-4 [&_svg]:text-primary-text">
            <SparklesIcon />
            {label}
          </div>
        )}
        <p
          ref={textRef}
          className="text-base leading-7 wrap-break-word whitespace-pre-wrap [overflow-clip-margin:20px]"
        >
          {segments.map((segment, i) => {
            if ("text" in segment)
              return <React.Fragment key={i}>{segment.text}</React.Fragment>
            const { index, remove, insert } = segment
            const decision = decisions[index]
            return (
              <span
                key={i}
                ref={(node) => {
                  changeRefs.current[index] = node
                }}
                // Scrolling leaves room for the popup above.
                className={cn(
                  "group/change scroll-mt-16 scroll-mb-6 outline-none select-text",
                  !decision && "cursor-pointer"
                )}
                data-active={open && target.index === index ? "" : undefined}
                role={decision ? undefined : "button"}
                tabIndex={decision ? undefined : 0}
                aria-label={
                  decision
                    ? undefined
                    : `Suggestion ${index + 1} of ${total}: ${describe(remove, insert)}. Press Y to accept, N to reject`
                }
                onFocus={(event) => {
                  if (
                    !movingFocus.current &&
                    event.target.matches(":focus-visible")
                  )
                    show(index, "pinned")
                }}
                onClick={(event) => {
                  if (getSelection()?.isCollapsed === false) return
                  show(index, "pinned", { x: event.clientX, y: event.clientY })
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return
                  event.preventDefault()
                  show(index, "pinned")
                }}
              >
                {remove && (
                  <Words
                    keep={decision && decision === "rejected"}
                    regrow={target.index >= 0}
                    className="line-through"
                    tint="bg-destructive/12 text-muted-foreground decoration-destructive group-data-active/change:bg-destructive/25 group-active/change:bg-destructive/40"
                  >
                    {remove}
                  </Words>
                )}
                {insert && (
                  <Words
                    keep={decision && decision === "accepted"}
                    regrow={target.index >= 0}
                    tint="bg-primary/12 group-data-active/change:bg-primary/30 group-active/change:bg-primary/45 dark:bg-primary/20 dark:group-data-active/change:bg-primary/40 dark:group-active/change:bg-primary/55"
                  >
                    {insert}
                  </Words>
                )}
              </span>
            )
          })}
        </p>
      </div>

      <div className="grid rounded-b-xl bg-muted/50 marble-fine py-2.5 pr-2.5 pl-4.5 text-sm inset-shadow-seam-y *:col-start-1 *:row-start-1 *:flex *:items-center *:justify-between *:gap-2 *:transition-opacity *:duration-180 *:ease-out group-data-keyboard/inline-diff:*:duration-0 *:inert:invisible *:inert:opacity-0 *:inert:transition-[opacity,visibility]">
        <div inert={reviewed}>
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="flex h-5.5 min-w-5.5 items-center justify-center rounded-md bg-card px-1.5 text-xs font-medium text-foreground tabular-nums shadow-chip">
              {pending.length}
            </span>
            <span className="@max-sm/inline-diff:sr-only">
              {pending.length === 1 ? "suggestion" : "suggestions"}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="flex @max-md/inline-diff:hidden">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous suggestion"
                onClick={() => step(-1)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next suggestion"
                onClick={() => step(1)}
              >
                <ChevronRightIcon />
              </Button>
            </span>
            <Button
              variant="outline"
              onClick={() => decide(pending, "rejected")}
            >
              Reject all
            </Button>
            <Button onClick={() => decide(pending, "accepted")}>
              Accept all
            </Button>
          </span>
        </div>
        <div inert={!reviewed}>
          <span className="flex items-center gap-1.5 font-medium [&_svg]:size-4 [&_svg]:text-primary-text">
            <CheckIcon />
            All changes reviewed
          </span>
          {history.length > 1 && (
            <Button
              ref={undoRef}
              variant="outline"
              onClick={(event) => undo(event.detail === 0)}
            >
              <ArrowUturnLeftIcon data-icon="inline-start" />
              Undo
            </Button>
          )}
        </div>
      </div>

      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next, { reason, event }) => {
          // Pressing an edit pins it. Closing first would flicker.
          const onEdit = pending.some((i) =>
            changeRefs.current[i]?.contains(event.target as Node)
          )
          if (!next && !(reason === "outside-press" && onEdit))
            setMode("closed")
        }}
      >
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            side="top"
            sideOffset={5}
            className="isolate z-overlay"
            anchor={anchor}
          >
            <PopoverPrimitive.Popup
              ref={popupRef}
              data-slot="inline-diff-popup"
              data-keyboard={instant ? "" : undefined}
              aria-label="Review suggestion"
              initialFocus={false}
              finalFocus={false}
              className="rim relative flex origin-(--transform-origin) gap-1.5 rounded-xl bg-popover p-1.5 text-popover-foreground shadow-md transition-[opacity,scale] duration-150 ease-out outline-none after:absolute after:-inset-2 after:-z-1 data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-100 data-keyboard:transition-none data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-opacity"
              // Focus stays on the words, so Y and N keep working.
              onPointerDown={(event) => event.preventDefault()}
              onMouseDown={(event) => event.preventDefault()}
            >
              <Button
                size="sm"
                tabIndex={-1}
                onClick={() => open && decide([target.index], "accepted")}
              >
                <CheckIcon data-icon="inline-start" />
                Accept
                <Shortcut>Y</Shortcut>
              </Button>
              <Button
                size="sm"
                variant="outline"
                tabIndex={-1}
                onClick={() => open && decide([target.index], "rejected")}
              >
                <XMarkIcon data-icon="inline-start" />
                Reject
                <Shortcut>N</Shortcut>
              </Button>
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>

      <span role="status" className="sr-only">
        {history.length > 1 &&
          (reviewed ? "All changes reviewed" : `${pending.length} left`)}
      </span>
    </div>
  )
}

// Dropped words collapse, tint and all, while the kept ones settle into the
// text. Afterwards they leave the page, so they can't be copied.
function Words({
  keep,
  regrow,
  tint,
  className,
  children,
}: {
  /** Undefined until the edit is decided. */
  keep: boolean | undefined
  /** Undo grows the words back. Off at first, or they would grow on page load. */
  regrow: boolean
  /** Colors the words lose once they are kept. */
  tint: string
  className?: string
  children: string
}) {
  const [before, words, after] = splitSpace(children)
  return (
    <span
      className={cn(
        // No line height of their own, or shrinking letters push the lines apart.
        "leading-0 [--collapse:460ms] motion-reduce:[--collapse:0ms]",
        "[transition:opacity_300ms,font-size_var(--collapse)_var(--ease-out),margin_var(--collapse)_var(--ease-out),display_var(--collapse)_allow-discrete]",
        keep === undefined && "not-first:ml-1",
        keep === false && "hidden text-[0px]/0 opacity-0",
        regrow && "starting:text-[0px] starting:opacity-0"
      )}
    >
      {before}
      <span
        className={cn(
          "rounded-sm box-decoration-clone p-0.5 group-focus-visible/change:ring-ring group-data-keyboard/inline-diff:group-focus-visible/change:ring-2",
          "[transition:background-color_var(--tint),color_var(--tint),text-decoration-color_300ms,padding_var(--collapse)_var(--ease-out)]",
          keep === undefined ? "[--tint:150ms]" : "[--tint:360ms]",
          className,
          keep ? "bg-transparent px-0 decoration-transparent" : tint,
          keep === false && "p-0",
          regrow && "starting:p-0"
        )}
      >
        {words}
      </span>
      {after}
    </span>
  )
}

function Shortcut({ children }: { children: React.ReactNode }) {
  return (
    <Kbd
      aria-hidden="true"
      className="-mr-1.5 h-5 min-w-5 px-1 pointer-coarse:hidden"
    >
      {children}
    </Kbd>
  )
}

export { InlineDiff }
