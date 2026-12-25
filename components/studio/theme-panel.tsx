"use client"

import { memo, useId, useState } from "react"
import { useParams } from "next/navigation"
import {
  ArrowUturnLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  MoonIcon,
  Square2StackIcon,
  SunIcon,
} from "@heroicons/react/24/outline"
import { useCopyToClipboard } from "usehooks-ts"

import {
  channelGradient,
  channels,
  dials,
  exportCss,
  formatOklch,
  instantWhileDragging,
  liveCss,
  parseColor,
  tokenGroups,
  type Dial,
  type Oklch,
  type Token,
  type TokenAlias,
} from "@/lib/studio"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Slider } from "@/components/ui/slider"
import { ColorPicker } from "./color-picker"
import {
  liveStyleId,
  useCanvasTokens,
  useStylesheet,
  useThemeEdits,
} from "./use-theme-edits"

export function ThemePanel({
  tokensBySlug,
  aliases,
}: {
  tokensBySlug: Record<string, Token[]>
  aliases: TokenAlias[]
}) {
  const { slug = "" } = useParams<{ slug?: string }>()
  const used = new Set<string>([
    ...(tokensBySlug[slug] ?? []),
    ...useCanvasTokens(aliases),
  ])
  const groups = Object.entries(tokenGroups)
    .map(([group, tokens]) => ({
      group,
      tokens: tokens.filter((token) => used.has(token)),
    }))
    .filter(({ tokens }) => tokens.length > 0)
  const {
    edits,
    mode,
    reset,
    toggleMode,
    setDial,
    resetDial,
    setToken,
    resetToken,
  } = useThemeEdits()
  const css = exportCss(edits)

  return (
    <aside
      id="theme-panel"
      aria-label="Theme"
      className="flex w-80 shrink-0 flex-col border-l bg-sidebar"
    >
      <style>{instantWhileDragging}</style>
      <style id={liveStyleId}>{liveCss(edits)}</style>
      <header className="flex h-14 shrink-0 items-center gap-1 border-b px-4">
        <h2 className="mr-auto font-heading font-bold">Theme</h2>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Toggle dark mode"
          onClick={toggleMode}
        >
          <SunIcon className="dark:hidden" />
          <MoonIcon className="hidden dark:block" />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Reset theme"
          disabled={!css}
          onClick={reset}
        >
          <ArrowUturnLeftIcon />
        </Button>
        <CopyCss css={css} />
      </header>
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          {dials.map((dial) => (
            <DialSlider
              key={dial.name}
              dial={dial}
              edit={edits.dials[dial.name]}
              onChange={(value) => setDial(dial, value)}
              onReset={() => resetDial(dial)}
            />
          ))}
        </div>
        {groups.map(({ group, tokens }) => (
          <section key={group} className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              {group}
            </h3>
            <Accordion className="shrink-0">
              {tokens.map((token) => (
                <TokenRow
                  key={token}
                  token={token}
                  edit={edits[mode][token]}
                  original={edits.originals?.[mode]?.[token]}
                  onChange={setToken}
                  onReset={resetToken}
                />
              ))}
            </Accordion>
          </section>
        ))}
      </div>
    </aside>
  )
}

type TokenProps = {
  token: Token
  edit: string | undefined
  original: string | undefined
  onChange: (token: Token, color: string, original: string) => void
  onReset: (token: Token) => void
}

// Memoized so dragging a slider only renders the row it belongs to.
const TokenRow = memo(function TokenRow(props: TokenProps) {
  const { token, edit, onReset } = props

  return (
    <AccordionItem value={token} className="relative">
      <AccordionTrigger className="items-center gap-2.5 px-3 py-2">
        <span
          data-swatch={token}
          className="size-5 rounded-md shadow-chip"
          style={{ backgroundColor: `var(--${token})` }}
        />
        {token}
      </AccordionTrigger>
      {edit && (
        <ResetButton
          label={token}
          className="absolute top-1 right-9"
          onClick={() => onReset(token)}
        />
      )}
      <AccordionContent className="flex flex-col gap-3 px-3 pt-3">
        <TokenEditor {...props} />
      </AccordionContent>
    </AccordionItem>
  )
})

function DialSlider({
  dial,
  edit,
  onChange,
  onReset,
}: {
  dial: Dial
  edit: string | undefined
  onChange: (value: number) => void
  onReset: () => void
}) {
  const initial = useStylesheet(() =>
    getComputedStyle(document.documentElement).getPropertyValue(
      `--${dial.name}`
    )
  )
  const { label, min, max, step, name } = dial

  return (
    <LabeledSlider
      label={label}
      min={min}
      max={max}
      step={step}
      value={parseFloat(edit ?? initial) || 0}
      onChange={onChange}
      onReset={edit ? onReset : undefined}
      track={
        name === "hue" || name === "tint"
          ? "linear-gradient(to right in oklch longer hue, oklch(0.65 0.12 0), oklch(0.65 0.12 360))"
          : undefined
      }
    />
  )
}

function TokenEditor({ token, edit, original, onChange, onReset }: TokenProps) {
  const initial = useStylesheet(() => {
    const swatch = document.querySelector(`[data-swatch="${token}"]`)
    return swatch ? getComputedStyle(swatch).backgroundColor : ""
  })
  const color = parseColor(edit ?? initial)
  if (!color) return null
  const before = edit && original ? parseColor(original) : undefined
  const update = (next: Oklch) =>
    before && formatOklch(next) === formatOklch(before)
      ? onReset(token)
      : onChange(token, formatOklch(next), initial)

  return (
    <>
      <ColorPicker color={color} onChange={update} />
      <Collapsible>
        <CollapsibleTrigger
          render={
            <Button variant="ghost" size="sm" className="group/fine w-full" />
          }
        >
          Fine-tune
          <ChevronDownIcon className="ml-auto transition-transform group-aria-expanded/fine:rotate-180" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="flex flex-col gap-3 px-1 pt-3 pb-1">
            {channels.map((channel) => (
              <LabeledSlider
                key={channel.name}
                label={channel.label}
                min={channel.min}
                max={channel.max}
                step={channel.step}
                value={color[channel.name]}
                onChange={(value) =>
                  update({ ...color, [channel.name]: value })
                }
                onReset={
                  before && before[channel.name] !== color[channel.name]
                    ? () =>
                        update({
                          ...color,
                          [channel.name]: before[channel.name],
                        })
                    : undefined
                }
                track={
                  channel.name === "a"
                    ? undefined
                    : channelGradient(color, channel)
                }
              />
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

function LabeledSlider({
  label,
  value,
  onChange,
  onReset,
  track,
  ...range
}: {
  label: string
  value: number
  onChange: (value: number) => void
  /** Given only while the value differs from its default. */
  onReset?: () => void
  track?: string
  min: number
  max: number
  step: number
}) {
  const id = useId()

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex h-5 items-center gap-1">
        <span id={id} className="mr-auto">
          {label}
        </span>
        {onReset && <ResetButton label={label} onClick={onReset} />}
        <span className="font-mono text-muted-foreground tabular-nums">
          {Number(value.toFixed(3))}
        </span>
      </div>
      <Slider
        aria-labelledby={id}
        value={value}
        onValueChange={(next) => typeof next === "number" && onChange(next)}
        style={{ "--track": track } as React.CSSProperties}
        className={
          track &&
          "**:data-[slot=slider-range]:invisible **:data-[slot=slider-track]:bg-(image:--track)"
        }
        {...range}
      />
    </div>
  )
}

function ResetButton({
  label,
  className,
  onClick,
}: {
  label: string
  className?: string
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      tooltip="Reset"
      aria-label={`Reset ${label}`}
      className={className}
      onClick={onClick}
    >
      <ArrowUturnLeftIcon />
    </Button>
  )
}

function CopyCss({ css }: { css: string }) {
  const [, copy] = useCopyToClipboard()
  const [copied, setCopied] = useState(false)

  return (
    <Button
      size="sm"
      disabled={!css}
      onClick={async () => {
        if (!(await copy(css))) return
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      }}
    >
      {copied ? <CheckIcon /> : <Square2StackIcon />}
      {copied ? "Copied" : "Copy CSS"}
    </Button>
  )
}
