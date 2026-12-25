"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"
import remend from "remend"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { SourceGlyph, type CitedSource } from "@/components/ui/cited-answer"
import { CodeBlockCopyButton } from "@/components/ui/code-block"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ThinkingLoader } from "@/components/ui/thinking-loader"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  ArrowPathIcon,
  ChevronRightIcon,
  HandThumbDownIcon,
  HandThumbUpIcon,
  StopIcon,
} from "@heroicons/react/24/outline"

const CARDS = 4

const defaultReasons = [
  "Not accurate",
  "Wrong source",
  "Too long",
  "Out of date",
]

const enter =
  "transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-opacity starting:translate-y-1 starting:opacity-0"

const panel =
  "grid grid-cols-1 grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-220 ease-out data-instant:duration-0 *:min-h-0 *:overflow-clip data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 not-data-instant:data-ending-style:duration-160 data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0 motion-reduce:transition-opacity"

type AnswerContext = {
  sources: CitedSource[]
  /** Source numbers being pointed at, as in the text: "1,3". */
  lit?: string
  setLit: React.Dispatch<React.SetStateAction<string | undefined>>
  /** Whether words fade in as they arrive. */
  streamed: boolean
}

const AnswerContext = React.createContext<AnswerContext>({
  sources: [],
  setLit: () => {},
  streamed: false,
})

const isLit = (lit: string | undefined, numbers: string) =>
  lit !== undefined &&
  numbers.split(",").some((number) => lit.split(",").includes(number))

/**
 * Markers as one group, after the punctuation: "set [1][3]." to "set.\uE0001,3\uE000".
 * Anything that isn't a source, like the year in "[2024]", stays as written.
 */
const tidyMarkers = (text: string, count: number) =>
  text.replace(
    /(?:\s*\[\d+(?:\s*,\s*\d+)*\])+([.,;:!?]*)/g,
    (run, punctuation) => {
      const numbers = run
        .match(/\d+/g)
        ?.filter((number) => Number(number) >= 1 && Number(number) <= count)
      return numbers?.length
        ? `${punctuation}\uE000${numbers.join(",")}\uE000`
        : run
    }
  )

/** Splits text into words, so each fades in once and holds on to its marker. */
function Words({ text }: { text: string }) {
  const { sources, streamed } = React.use(AnswerContext)
  return tidyMarkers(text, sources.length)
    .match(/\s*\S+|\s+/g)
    ?.map((word, i) => {
      const [before, numbers, after] = word.trimStart().split("\uE000")
      return (
        <React.Fragment key={i}>
          {/* Outside the span, so the line can still break here. */}
          {word.slice(0, word.length - word.trimStart().length)}
          <span
            className={cn(
              numbers && "whitespace-nowrap",
              streamed &&
                "transition-[opacity,filter] duration-300 ease-out starting:opacity-0 starting:blur-[3px] motion-reduce:starting:blur-none"
            )}
          >
            {before}
            {numbers && <Citation numbers={numbers} />}
            {after}
          </span>
        </React.Fragment>
      )
    })
}

const words = (children: React.ReactNode) =>
  React.Children.map(children, (child) =>
    typeof child === "string" ? <Words text={child} /> : child
  )

// Kept outside the component: new functions would remount every word.
const markdown: Components = {
  p: ({ children }) => <p>{words(children)}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold">{words(children)}</strong>
  ),
  em: ({ children }) => <em>{words(children)}</em>,
  h1: ({ children }) => <h3 className="font-semibold">{words(children)}</h3>,
  h2: ({ children }) => <h3 className="font-semibold">{words(children)}</h3>,
  h3: ({ children }) => <h3 className="font-semibold">{words(children)}</h3>,
  ul: ({ children }) => (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted-foreground">
      {children}
    </ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="flex list-decimal flex-col gap-1.5 pl-5 marker:text-muted-foreground"
    >
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{words(children)}</li>,
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-primary-text underline underline-offset-4"
    >
      {words(children)}
    </a>
  ),
  table: ({ children }) => <Table>{children}</Table>,
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children, style }) => (
    <TableHead style={style}>{words(children)}</TableHead>
  ),
  td: ({ children, style }) => (
    <TableCell style={style}>{words(children)}</TableCell>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="rounded-md bg-muted px-1 py-0.5 font-mono text-[0.875em] in-[pre]:p-0">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="overflow-x-auto rounded-lg bg-muted p-3 leading-6 shadow-well">
      {children}
    </pre>
  ),
}

function Citation({ numbers }: { numbers: string }) {
  const { sources, lit, setLit } = React.use(AnswerContext)
  const cited = numbers.split(",").flatMap((n) => sources[Number(n) - 1] ?? [])
  return (
    <Popover
      onOpenChange={(open) =>
        setLit((current) =>
          open ? numbers : current === numbers ? undefined : current
        )
      }
    >
      <PopoverTrigger
        openOnHover
        delay={120}
        closeDelay={100}
        data-lit={isLit(lit, numbers) ? "" : undefined}
        aria-label={`Sources: ${cited.map((s) => s.site).join(", ")}`}
        className="relative -top-px ml-1 inline-flex h-5 cursor-pointer items-center gap-1 rounded-md bg-muted px-1.5 align-middle text-xs leading-none font-medium text-muted-foreground transition-[background-color,color,translate] duration-150 ease-out outline-none after:absolute after:-inset-1 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px data-lit:bg-primary/12 data-lit:text-foreground dark:data-lit:bg-primary/25"
      >
        <span className="max-w-32 truncate">{cited[0].site}</span>
        {cited.length > 1 && (
          <span className="tabular-nums opacity-70">+{cited.length - 1}</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="gap-0.5 p-1.5">
        {cited.map((source) => (
          <SourceLink
            key={source.id}
            source={source}
            className="flex flex-col gap-1 rounded-md p-2 [a]:hover:bg-muted"
          >
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <SourceGlyph source={source} />
              <span className="truncate">
                {source.site}
                {source.date && ` · ${source.date}`}
              </span>
            </span>
            <span className="font-medium wrap-anywhere">{source.title}</span>
            {source.quote && (
              <span className="line-clamp-3 text-muted-foreground">
                {source.quote}
              </span>
            )}
          </SourceLink>
        ))}
      </PopoverContent>
    </Popover>
  )
}

/** A link when the source has somewhere to go. */
function SourceLink({
  source,
  className,
  ...props
}: React.ComponentProps<"a"> & { source: CitedSource }) {
  const styles = cn(
    "transition-[background-color,box-shadow,translate] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    className
  )
  if (!source.url)
    return (
      <a className={cn(styles, "pointer-fine:cursor-default")} {...props} />
    )
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noreferrer"
      className={styles}
      {...props}
    />
  )
}

function SourceCards() {
  const { sources, lit, setLit } = React.use(AnswerContext)
  const [open, setOpen] = React.useState(false)
  // The keyboard skips the motion.
  const [instant, setInstant] = React.useState(false)
  const gridRef = React.useRef<HTMLDivElement>(null)
  const folds = sources.length > CARDS
  const visible = folds && !open ? CARDS - 1 : CARDS

  const card = (source: CitedSource, i: number) => (
    <SourceLink
      key={source.id}
      source={source}
      tabIndex={source.url ? undefined : -1}
      data-lit={isLit(lit, String(i + 1)) ? "" : undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setLit(String(i + 1))
      }}
      onPointerLeave={() => setLit(undefined)}
      className="flex min-w-0 flex-col gap-1.5 rounded-lg bg-card p-2.5 text-xs shadow-chip hover:bg-muted data-lit:bg-primary/12 dark:data-lit:bg-primary/25 [&[href]]:active:translate-y-px"
    >
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <SourceGlyph source={source} />
        <span className="min-w-0 flex-1 truncate">{source.site}</span>
        <span className="tabular-nums opacity-60">{i + 1}</span>
      </span>
      <span className="line-clamp-2 leading-4.5 font-medium wrap-anywhere">
        {source.title}
      </span>
    </SourceLink>
  )

  return (
    <div role="group" aria-label="Sources">
      <div ref={gridRef} className="grid grid-cols-2 gap-2 @lg:grid-cols-4">
        {sources.slice(0, visible).map(card)}
        {folds && !open && (
          <button
            type="button"
            onClick={(event) => {
              // A click from the keyboard has no click count.
              setInstant(event.detail === 0)
              flushSync(() => setOpen(true))
              // This tile is gone; carry on from the source in its place.
              const next = gridRef.current?.lastElementChild
              if (next instanceof HTMLElement)
                next.focus({ preventScroll: true })
            }}
            className="flex cursor-pointer flex-col items-start justify-between gap-1.5 rounded-lg bg-muted p-2.5 text-xs text-muted-foreground shadow-well transition-[color,translate] duration-150 ease-out outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px"
          >
            <span className="flex -space-x-1">
              {sources.slice(CARDS - 1, CARDS + 2).map((source) => (
                <SourceGlyph key={source.id} source={source} />
              ))}
            </span>
            <span className="font-medium">
              {sources.length - CARDS + 1} more
            </span>
          </button>
        )}
      </div>
      {folds && (
        <CollapsiblePrimitive.Root open={open}>
          <CollapsiblePrimitive.Panel
            data-instant={instant ? "" : undefined}
            className={panel}
          >
            {/* Padding leaves room for the shadows, which would be clipped. */}
            <div className="-mx-1 -mb-1 px-1">
              <div className="grid grid-cols-2 gap-2 pt-2 pb-1 @lg:grid-cols-4">
                {sources
                  .slice(CARDS)
                  .map((source, i) => card(source, i + CARDS))}
              </div>
            </div>
          </CollapsiblePrimitive.Panel>
        </CollapsiblePrimitive.Root>
      )}
    </div>
  )
}

type AnswerFeedback = { value: "up" | "down"; reason?: string }

function AIAnswer({
  question,
  sources = [],
  answer,
  status = "done",
  followUps = [],
  onFollowUp,
  onStop,
  onRegenerate,
  onFeedback,
  feedbackReasons = defaultReasons,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  question?: React.ReactNode
  /** Numbered in this order, from 1. */
  sources?: CitedSource[]
  /** Markdown so far. "[1]" or "[1,3]" cites sources by number. */
  answer: string
  status?: "reading" | "writing" | "done" | "stopped"
  /** Questions to ask next, shown once it's done. */
  followUps?: string[]
  onFollowUp?: (question: string) => void
  /** Adds a Stop button while it's working. */
  onStop?: () => void
  onRegenerate?: () => void
  /** Adds thumbs up and down. Called with undefined when taken back. */
  onFeedback?: (feedback?: AnswerFeedback) => void
  /** Offered after a thumbs down. */
  feedbackReasons?: string[]
}) {
  const working = status === "reading" || status === "writing"
  const [streamed, setStreamed] = React.useState(working)
  if (working && !streamed) setStreamed(true)
  const [lit, setLit] = React.useState<string>()
  const context = React.useMemo(
    () => ({ sources, lit, setLit, streamed }),
    [sources, lit, streamed]
  )
  const [feedback, setFeedback] = React.useState<AnswerFeedback>()
  // The keyboard skips the motion.
  const [instant, setInstant] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)

  function give(next?: AnswerFeedback) {
    setFeedback(next)
    onFeedback?.(next)
  }

  const text = working
    ? // Leave out a marker that's still being written.
      remend(answer.replace(/\s*\[[\d,\s]*$/, ""))
    : answer

  return (
    <AnswerContext value={context}>
      <div
        ref={rootRef}
        data-slot="ai-answer"
        data-status={status}
        tabIndex={-1}
        className={cn(
          "@container rim relative w-full rounded-xl bg-card text-sm text-card-foreground shadow-slab outline-none",
          className
        )}
        {...props}
      >
        <div className="flex flex-col gap-4 p-4">
          {question && (
            <h2 className="font-heading text-lg leading-6 font-semibold text-balance wrap-anywhere">
              {question}
            </h2>
          )}
          {sources.length > 0 && <SourceCards />}
          {status === "stopped" ? (
            <span className="text-muted-foreground">Stopped</span>
          ) : (
            streamed && (
              <ThinkingLoader
                variant="plain"
                phases={[
                  sources.length
                    ? `Reading ${sources.length} ${sources.length === 1 ? "source" : "sources"}`
                    : "Thinking",
                  "Writing",
                ]}
                phase={status === "reading" ? 0 : 1}
                done={!working}
                doneLabel={(seconds = 0) =>
                  `Answered in ${seconds.toFixed(1)}s`
                }
              />
            )
          )}
          {text && (
            <div
              aria-busy={working}
              className="flex flex-col gap-3 text-base leading-7 wrap-break-word"
            >
              <Markdown components={markdown} remarkPlugins={[remarkGfm]}>
                {text}
              </Markdown>
            </div>
          )}
          {status === "done" && followUps.length > 0 && (
            <ul
              aria-label="Related questions"
              className={cn("-mx-2 flex flex-col", enter)}
            >
              {followUps.map((followUp) => (
                <li key={followUp} className="border-t border-border/60">
                  <button
                    type="button"
                    onClick={() => onFollowUp?.(followUp)}
                    className="group/follow-up flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-2.5 text-left transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-foreground/8"
                  >
                    <span className="min-w-0 flex-1">{followUp}</span>
                    <ChevronRightIcon className="size-3.5 shrink-0 stroke-2 text-muted-foreground transition-[translate] duration-150 ease-out group-hover/follow-up:translate-x-0.5 motion-reduce:transition-none" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {(!working || onStop) && (
          <div className="rounded-b-xl border-t bg-muted/50 marble-fine px-3 py-2">
            {working ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  // This button is about to go; stay on the answer.
                  rootRef.current?.focus({ preventScroll: true })
                  onStop?.()
                }}
              >
                <StopIcon data-icon="inline-start" />
                Stop
              </Button>
            ) : (
              <div className={cn("flex items-center gap-1", enter)}>
                <CodeBlockCopyButton
                  size="icon-sm"
                  value={answer.replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "")}
                />
                {onRegenerate && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Regenerate"
                    onClick={() => {
                      // This button is about to go; stay on the answer.
                      rootRef.current?.focus({ preventScroll: true })
                      setFeedback(undefined)
                      setLit(undefined)
                      onRegenerate()
                    }}
                  >
                    <ArrowPathIcon />
                  </Button>
                )}
                {onFeedback && (
                  <ToggleGroup
                    size="sm"
                    className="ml-auto"
                    aria-label="Rate this answer"
                    value={feedback ? [feedback.value] : []}
                    onValueChange={([value], { event }) => {
                      setInstant("detail" in event && event.detail === 0)
                      give(
                        value === "up" || value === "down"
                          ? { value }
                          : undefined
                      )
                    }}
                  >
                    <ToggleGroupItem value="up" aria-label="Good answer">
                      <HandThumbUpIcon />
                    </ToggleGroupItem>
                    <ToggleGroupItem value="down" aria-label="Bad answer">
                      <HandThumbDownIcon />
                    </ToggleGroupItem>
                  </ToggleGroup>
                )}
              </div>
            )}
            <CollapsiblePrimitive.Root
              open={
                !working &&
                feedback?.value === "down" &&
                feedbackReasons.length > 0
              }
            >
              <CollapsiblePrimitive.Panel
                data-instant={instant ? "" : undefined}
                className={panel}
                onTransitionEnd={({ target, currentTarget }) => {
                  // It can open below the fold.
                  if (target !== currentTarget) return
                  const calm = matchMedia("(prefers-reduced-motion: reduce)")
                  currentTarget.scrollIntoView({
                    block: "nearest",
                    behavior: calm.matches ? "instant" : "smooth",
                  })
                }}
              >
                <div>
                  <ToggleGroup
                    size="sm"
                    variant="outline"
                    aria-label="What went wrong?"
                    className="flex-wrap px-0.5 pt-2 pb-1"
                    value={feedback?.reason ? [feedback.reason] : []}
                    onValueChange={([reason]) =>
                      give({ value: "down", reason })
                    }
                  >
                    {feedbackReasons.map((reason) => (
                      <ToggleGroupItem key={reason} value={reason}>
                        {reason}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </div>
              </CollapsiblePrimitive.Panel>
            </CollapsiblePrimitive.Root>
          </div>
        )}
      </div>
    </AnswerContext>
  )
}

export { AIAnswer, type AnswerFeedback }
