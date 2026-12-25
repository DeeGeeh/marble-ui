"use client"

import * as React from "react"
import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { useDebounceCallback } from "usehooks-ts"
import { cn } from "@/lib/utils"

import { Button, buttonVariants } from "@/components/ui/button"
import { CodeBlockCopyButton } from "@/components/ui/code-block"
import { ArrowUpRightIcon, XMarkIcon } from "@heroicons/react/24/outline"

// Long enough to cross from one marker to the next without a flash.
const LINGER_MS = 80

type CitedSource = {
  id: string
  /** Where it's from: "Tokenwise", "Handbook.pdf". */
  site: string
  title: string
  url?: string
  date?: string
  /** The passage that backs the answer. */
  quote?: string
  /** Phrases to mark in the quote. */
  highlight?: string[]
  /** Defaults to the first letter of `site`. */
  icon?: React.ReactNode
}

type CitedSegment = {
  text: string
  /** Ids of the sources that back this text. */
  cite?: string[]
  /** Start a new paragraph. */
  paragraph?: boolean
}

/** A source, and the one piece of text it was picked from, if any. */
type Pick = { source: string; segment?: number }

// A source on its own covers every place it's cited.
const covers = (a: Pick | undefined, b: Pick) =>
  a?.source === b.source &&
  (a.segment === undefined ||
    b.segment === undefined ||
    a.segment === b.segment)

const samePick = (a: Pick | undefined, b: Pick) =>
  a?.source === b.source && a.segment === b.segment

function toParagraphs(segments: CitedSegment[]) {
  const paragraphs: (CitedSegment & { index: number })[][] = []
  segments.forEach((segment, index) => {
    if (segment.paragraph || !paragraphs.length) paragraphs.push([])
    paragraphs.at(-1)?.push({ ...segment, index })
  })
  return paragraphs
}

function CitedAnswer({
  segments,
  sources,
  pagesRead,
  defaultOpen,
  className,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** The answer, in order. */
  segments: CitedSegment[]
  /** Numbered in this order. */
  sources: CitedSource[]
  /** Shown next to the source count. */
  pagesRead?: number
  /** Id of the source that starts open. */
  defaultOpen?: string
}) {
  const id = React.useId()
  const [over, setOver] = React.useState<Pick>()
  const [open, setOpen] = React.useState<Pick | undefined>(
    defaultOpen ? { source: defaultOpen } : undefined
  )
  // The keyboard skips the motion.
  const [instant, setInstant] = React.useState(false)
  const openerRef = React.useRef<HTMLButtonElement>(null)
  const revealRef = React.useRef(false)
  const previewRefs = React.useRef<Record<string, HTMLDivElement | null>>({})
  const clearOver = useDebounceCallback(setOver, LINGER_MS)
  const chipRefs = React.useRef<Record<string, HTMLButtonElement | null>>({})
  // Pointing at something wins over what's open.
  const lit = over ?? open

  function point(pick?: Pick) {
    clearOver.cancel()
    setOver(pick)
  }

  function close(viaKeyboard: boolean) {
    if (!open) return
    setInstant(viaKeyboard)
    const opener = openerRef.current ?? chipRefs.current[open.source]
    opener?.focus()
    point(undefined)
    setOpen(undefined)
  }

  // The preview can open below the fold. Once now, and once it's full height,
  // since the page may be too short to scroll until then.
  React.useEffect(() => {
    const preview = open && previewRefs.current[open.source]
    if (!preview || !revealRef.current) return
    revealRef.current = false
    const calm =
      instant || matchMedia("(prefers-reduced-motion: reduce)").matches
    const reveal = () =>
      preview.scrollIntoView({
        block: "nearest",
        behavior: calm ? "instant" : "smooth",
      })
    reveal()
    const clip = preview.parentElement
    if (!clip) return
    const observer = new ResizeObserver(() => {
      if (clip.offsetHeight < preview.offsetHeight) return
      observer.disconnect()
      reveal()
    })
    observer.observe(clip)
    return () => observer.disconnect()
  }, [open, instant])

  const pickProps = (pick: Pick) => ({
    type: "button" as const,
    "aria-expanded": open?.source === pick.source,
    "aria-controls": `${id}-${pick.source}`,
    "data-lit": covers(lit, pick) ? "" : undefined,
    "data-open": covers(open, pick) ? "" : undefined,
    "data-dim": lit && lit.source !== pick.source ? "" : undefined,
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") point(pick)
    },
    onPointerLeave: () => clearOver(undefined),
    onFocus: (event: React.FocusEvent) => {
      if (event.target.matches(":focus-visible")) point(pick)
    },
    onBlur: () => point(undefined),
    onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
      const next = samePick(open, pick) ? undefined : pick
      openerRef.current = event.currentTarget
      revealRef.current = next !== undefined
      // A click from the keyboard has no click count.
      setInstant(event.detail === 0)
      setOpen(next)
    },
  })

  return (
    <div
      data-slot="cited-answer"
      className={cn(
        "rim relative w-full rounded-xl bg-card p-4 text-sm text-card-foreground shadow-slab",
        className
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || event.key !== "Escape" || !open) return
        event.preventDefault()
        event.stopPropagation()
        close(true)
      }}
      {...props}
    >
      <div className="mb-3 flex items-center gap-2 text-muted-foreground">
        <span aria-hidden="true" className="flex -space-x-1">
          {sources.map((source) => (
            <SourceGlyph key={source.id} source={source} />
          ))}
        </span>
        {sources.length} {sources.length === 1 ? "source" : "sources"}
        {pagesRead !== undefined && ` · ${pagesRead} pages read`}
      </div>

      <div className="flex flex-col gap-3 text-base leading-7">
        {toParagraphs(segments).map((paragraph) => (
          <p key={paragraph[0].index} className="wrap-break-word">
            {paragraph.map(({ text, cite = [], index }) => {
              const words = text.trim()
              const start = text.indexOf(words)
              // The last word holds on to its markers across a line break.
              const last = words.lastIndexOf(" ") + 1
              const cited = cite.flatMap((source) => {
                const number = sources.findIndex((s) => s.id === source) + 1
                return number ? { number, ...sources[number - 1] } : []
              })
              const isLit = cite.some((source) =>
                covers(lit, { source, segment: index })
              )
              return (
                <React.Fragment key={index}>
                  {text.slice(0, start)}
                  <span
                    data-lit={isLit ? "" : undefined}
                    className="rounded-sm box-decoration-clone py-0.5 transition-[background-color] duration-150 ease-out data-lit:bg-primary/12 dark:data-lit:bg-primary/25"
                  >
                    {words.slice(0, last)}
                    <span className={cn(cited.length && "whitespace-nowrap")}>
                      {words.slice(last)}
                      {cited.map((source) => (
                        <button
                          key={source.id}
                          {...pickProps({ source: source.id, segment: index })}
                          aria-label={`Source ${source.number}: ${source.site}, ${source.title}`}
                          className="relative -top-px ml-1 inline-flex h-4.5 min-w-4.5 cursor-pointer items-center justify-center rounded-md bg-card px-1 align-middle text-[0.6875rem] leading-none font-medium text-muted-foreground tabular-nums shadow-chip transition-[opacity,background-color,color,translate] duration-150 ease-out outline-none after:absolute after:-inset-1 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px data-dim:opacity-50 not-data-open:data-lit:text-foreground data-open:bg-primary data-open:text-primary-foreground"
                        >
                          {source.number}
                        </button>
                      ))}
                    </span>
                  </span>
                  {text.slice(start + words.length)}
                </React.Fragment>
              )
            })}
          </p>
        ))}
      </div>

      <ul aria-label="Sources" className="-mx-1.5 mt-4 flex flex-wrap gap-1.5">
        {sources.map((source, i) => (
          <li key={source.id} className="max-w-full">
            <button
              {...pickProps({ source: source.id })}
              ref={(node) => {
                chipRefs.current[source.id] = node
              }}
              aria-label={`Source ${i + 1}: ${source.site}, ${source.title}`}
              className="relative flex h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-lg pr-2.5 pl-1.5 text-muted-foreground transition-[opacity,background-color,box-shadow,color,translate] duration-150 ease-out outline-none after:absolute after:-inset-0.75 focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px aria-expanded:bg-muted aria-expanded:text-foreground aria-expanded:shadow-well data-dim:opacity-50 data-lit:bg-muted data-lit:text-foreground"
            >
              <SourceGlyph source={source} />
              <span className="truncate">{source.site}</span>
              <span className="text-xs tabular-nums opacity-60">{i + 1}</span>
            </button>
          </li>
        ))}
      </ul>

      {/* One panel each: switching closes one while the next opens, so the card
          glides between their heights. */}
      {sources.map((source) => (
        <CollapsiblePrimitive.Root
          key={source.id}
          open={open?.source === source.id}
        >
          <CollapsiblePrimitive.Panel
            id={`${id}-${source.id}`}
            role="region"
            aria-label={`${source.site}, ${source.title}`}
            data-instant={instant ? "" : undefined}
            className={cn(
              "grid grid-cols-1 grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-220 ease-out data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0 motion-reduce:transition-opacity",
              // Quicker to leave, unless another one is taking its place.
              !open && "not-data-instant:data-ending-style:duration-160"
            )}
          >
            <div className="min-h-0 overflow-clip">
              <Preview
                ref={(node) => {
                  previewRefs.current[source.id] = node
                }}
                source={source}
                onClose={(event) => close(event.detail === 0)}
              />
            </div>
          </CollapsiblePrimitive.Panel>
        </CollapsiblePrimitive.Root>
      ))}
    </div>
  )
}

function Preview({
  ref,
  source,
  onClose,
}: {
  ref: React.RefCallback<HTMLDivElement>
  source: CitedSource
  onClose: (event: React.MouseEvent) => void
}) {
  const { site, title, url, date, quote, highlight = [] } = source
  const marks = highlight.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  const parts = marks.length
    ? quote?.split(new RegExp(`(${marks.join("|")})`))
    : quote && [quote]

  return (
    <div ref={ref} className="scroll-my-6 pt-3">
      <div className="rounded-lg bg-muted p-3 shadow-well">
        <div className="flex items-center gap-2 text-muted-foreground">
          <SourceGlyph source={source} />
          <span className="min-w-0 flex-1 truncate">
            {site}
            {date && ` · ${date}`}
          </span>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label="Close source"
            onClick={onClose}
          >
            <XMarkIcon />
          </Button>
        </div>
        <div className="mt-1.5 font-medium wrap-anywhere">{title}</div>
        {parts && (
          <blockquote className="mt-2 border-l-2 pl-3 leading-6 wrap-anywhere text-muted-foreground">
            {Array.from(parts, (part, i) =>
              i % 2 ? (
                <mark
                  key={i}
                  className="rounded-sm bg-primary/12 box-decoration-clone py-0.5 text-foreground dark:bg-primary/25"
                >
                  {part}
                </mark>
              ) : (
                part
              )
            )}
          </blockquote>
        )}
        {(url || quote) && (
          <div className="mt-3 flex items-center gap-1.5">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ size: "xs", variant: "outline" })}
              >
                Open source
                <ArrowUpRightIcon data-icon="inline-end" />
              </a>
            )}
            {quote && <CodeBlockCopyButton value={quote} />}
          </div>
        )}
      </div>
    </div>
  )
}

function SourceGlyph({ source }: { source: CitedSource }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-5 shrink-0 items-center justify-center rounded-md bg-card text-[0.6875rem] font-semibold text-foreground/75 shadow-chip [&_svg]:size-3"
    >
      {source.icon ?? source.site.charAt(0).toUpperCase()}
    </span>
  )
}

export { CitedAnswer, SourceGlyph, type CitedSegment, type CitedSource }
