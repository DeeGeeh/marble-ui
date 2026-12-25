"use client"

import * as React from "react"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import {
  addDays,
  differenceInCalendarDays,
  isSameDay,
  max as latest,
  min as earliest,
  startOfDay,
  startOfMonth,
  startOfQuarter,
  startOfYear,
  subDays,
  subMonths,
  subYears,
  endOfMonth,
} from "date-fns"
import type { DayPickerProps } from "react-day-picker"
import { useMediaQuery } from "usehooks-ts"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control"
import { CalendarIcon, ChevronDownIcon } from "@heroicons/react/24/outline"

type DateRange = { from: Date; to: Date }

type DateRangePreset = {
  id: string
  label: string
  range: (today: Date) => DateRange
}

const defaultPresets: DateRangePreset[] = [
  { id: "today", label: "Today", range: (d) => ({ from: d, to: d }) },
  {
    id: "yesterday",
    label: "Yesterday",
    range: (d) => ({ from: subDays(d, 1), to: subDays(d, 1) }),
  },
  {
    id: "7d",
    label: "Last 7 days",
    range: (d) => ({ from: subDays(d, 6), to: d }),
  },
  {
    id: "30d",
    label: "Last 30 days",
    range: (d) => ({ from: subDays(d, 29), to: d }),
  },
  {
    id: "90d",
    label: "Last 90 days",
    range: (d) => ({ from: subDays(d, 89), to: d }),
  },
  {
    id: "month",
    label: "This month",
    range: (d) => ({ from: startOfMonth(d), to: d }),
  },
  {
    id: "last-month",
    label: "Last month",
    range: (d) => ({
      from: startOfMonth(subMonths(d, 1)),
      to: startOfDay(endOfMonth(subMonths(d, 1))),
    }),
  },
  {
    id: "quarter",
    label: "This quarter",
    range: (d) => ({ from: startOfQuarter(d), to: d }),
  },
  {
    id: "year",
    label: "Year to date",
    range: (d) => ({ from: startOfYear(d), to: d }),
  },
]

const comparisons = [
  { value: "off", label: "Off" },
  { value: "period", label: "Previous period" },
  { value: "year", label: "Previous year" },
] as const

type Comparison = (typeof comparisons)[number]["value"]

const daysIn = ({ from, to }: DateRange) =>
  differenceInCalendarDays(to, from) + 1

const isSameRange = (a: DateRange, b: DateRange) =>
  isSameDay(a.from, b.from) && isSameDay(a.to, b.to)

const between = (a: Date, b: Date): DateRange => ({
  from: earliest([a, b]),
  to: latest([a, b]),
})

function comparisonFor(range: DateRange, comparison: Comparison) {
  if (comparison === "off") return undefined
  if (comparison === "year")
    return { from: subYears(range.from, 1), to: subYears(range.to, 1) }
  const from = subDays(range.from, daysIn(range))
  return { from, to: addDays(from, daysIn(range) - 1) }
}

function formatRange({ from, to }: DateRange, locale = "en-US") {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).formatRange(
    from,
    to
  )
}

type PanelProps = Pick<DayPickerProps, "locale" | "weekStartsOn"> & {
  /** Shortcuts beside the calendar. Pass an empty list to hide them. */
  presets?: DateRangePreset[]
  /** Lets people pick a range to compare with. */
  compare?: boolean
  defaultCompare?: Comparison
  /** The first day that can be picked. */
  min?: Date
  /** The last day that can be picked. Defaults to today. */
  max?: Date
}

function DateRangePicker({
  value: valueProp,
  defaultValue,
  onChange,
  defaultCompare = "off",
  placeholder = "Pick dates",
  className,
  presets,
  compare,
  min,
  max,
  locale,
  weekStartsOn,
  ...props
}: Omit<
  React.ComponentProps<typeof Button>,
  "value" | "defaultValue" | "onChange" | "children"
> &
  PanelProps & {
    value?: DateRange
    defaultValue?: DateRange
    /** Called on Apply, with the range to compare with, if any. */
    onChange?: (range: DateRange, comparedTo?: DateRange) => void
    placeholder?: string
  }) {
  const [open, setOpen] = React.useState(false)
  const [picked, setPicked] = React.useState(defaultValue)
  const [comparison, setComparison] = React.useState(defaultCompare)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const value = valueProp ?? picked

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn("group/range tabular-nums", className)}
            {...props}
          />
        }
      >
        <CalendarIcon data-icon="inline-start" />
        {/* The server and the browser can disagree on the dash's spacing. */}
        <span suppressHydrationWarning className="truncate">
          {value ? formatRange(value, locale?.code) : placeholder}
        </span>
        <ChevronDownIcon
          data-icon="inline-end"
          className="text-muted-foreground transition-[rotate] duration-150 ease-out group-aria-expanded/range:rotate-180 motion-reduce:transition-none"
        />
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        align="start"
        className="max-h-(--available-height) w-[min(21rem,calc(100vw-1rem))] gap-0 p-0 md:w-auto"
        initialFocus={(type) =>
          (type === "keyboard" &&
            contentRef.current?.querySelector<HTMLElement>(
              "[data-range-end=true]"
            )) ||
          contentRef.current
        }
      >
        {/* Mounted per opening, so closing without Apply forgets the edits. */}
        <DateRangePanel
          {...{ presets, compare, min, max, locale, weekStartsOn }}
          defaultRange={value}
          defaultCompare={comparison}
          onCancel={() => setOpen(false)}
          onApply={(range, nextComparison) => {
            setPicked(range)
            setComparison(nextComparison)
            onChange?.(range, comparisonFor(range, nextComparison))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

function DateRangePanel({
  presets = defaultPresets,
  compare = false,
  defaultCompare = "off",
  min,
  max,
  locale,
  weekStartsOn,
  defaultRange,
  onApply,
  onCancel,
}: PanelProps & {
  defaultRange?: DateRange
  onApply: (range: DateRange, comparison: Comparison) => void
  onCancel: () => void
}) {
  const [today] = React.useState(() => startOfDay(new Date()))
  const wide = useMediaQuery("(min-width: 48rem)")
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)")
  const lastDay = max ?? today

  const [range, setRange] = React.useState(defaultRange)
  // The first click of a new range, until the second one ends it.
  const [anchor, setAnchor] = React.useState<Date>()
  const [over, setOver] = React.useState<Date>()
  const [comparison, setComparison] = React.useState(defaultCompare)
  const [preset, setPreset] = React.useState(
    () =>
      defaultRange &&
      presets.find((p) => isSameRange(p.range(today), defaultRange))?.id
  )

  const monthFor = (to: Date) => (wide ? subMonths(to, 1) : to)
  const [month, setMonth] = React.useState(() =>
    monthFor(defaultRange?.to ?? lastDay)
  )

  // The picked preset can start out of view in the phone's row.
  const presetsRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const row = presetsRef.current
    const active = row?.querySelector<HTMLElement>("[aria-pressed=true]")
    if (!row || !active) return
    row.scrollLeft =
      active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2
  }, [])

  const preview = anchor && over && between(anchor, over)
  const shown = preview ?? range
  const comparedTo =
    compare && shown ? comparisonFor(shown, comparison) : undefined

  function pickDay(day: Date) {
    setPreset(undefined)
    setOver(undefined)
    setAnchor(anchor ? undefined : day)
    setRange(between(anchor ?? day, day))
  }

  const isOutside = ({ from, to }: DateRange) =>
    from > lastDay || (min !== undefined && to < startOfDay(min))

  function pickPreset({ id, range }: DateRangePreset) {
    const { from, to } = range(today)
    const next = {
      from: min ? latest([from, min]) : from,
      to: earliest([to, lastDay]),
    }
    setPreset(id)
    setAnchor(undefined)
    setOver(undefined)
    setRange(next)
    setMonth(monthFor(next.to))
  }

  return (
    <>
      <div className="flex min-h-0 flex-col overflow-y-auto md:flex-row">
        {presets.length > 0 && (
          <div
            ref={presetsRef}
            role="group"
            aria-label="Presets"
            className="relative flex shrink-0 scroll-fade-x scrollbar-none gap-0.5 overflow-x-auto border-b p-2 md:w-36 md:flex-col md:border-r md:border-b-0"
          >
            {presets.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant="ghost"
                aria-pressed={preset === p.id}
                disabled={isOutside(p.range(today))}
                className="justify-start text-muted-foreground aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:shadow-well"
                onClick={() => pickPreset(p)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        )}
        <div onPointerLeave={() => setOver(undefined)}>
          <Calendar
            mode="range"
            className="p-3"
            classNames={{
              root: "w-full md:w-fit",
              weeks_before_enter: "animate-month-from-left",
              weeks_after_enter: "animate-month-from-right",
              weeks_before_exit: "animate-month-away",
              weeks_after_exit: "animate-month-away",
              caption_before_enter: "animate-month-from-left",
              caption_after_enter: "animate-month-from-right",
              caption_before_exit: "animate-month-away",
              caption_after_exit: "animate-month-away",
            }}
            locale={locale}
            weekStartsOn={weekStartsOn}
            numberOfMonths={wide ? 2 : 1}
            // Always six weeks, so nothing jumps between months.
            fixedWeeks
            showOutsideDays={false}
            animate={!calm}
            month={month}
            onMonthChange={setMonth}
            startMonth={min}
            endMonth={lastDay}
            disabled={[{ after: lastDay }, ...(min ? [{ before: min }] : [])]}
            selected={anchor ? { from: anchor, to: anchor } : range}
            onSelect={(_, day) => pickDay(day)}
            onDayMouseEnter={(day, { disabled }) => {
              if (anchor && !disabled) setOver(day)
            }}
            onDayFocus={(day, { disabled }) => {
              if (anchor && !disabled) setOver(day)
            }}
            modifiers={{
              preview: preview ?? false,
              preview_from: preview?.from ?? false,
              preview_to: preview?.to ?? false,
              compared: comparedTo ?? false,
              compared_from: comparedTo?.from ?? false,
              compared_to: comparedTo?.to ?? false,
            }}
            modifiersClassNames={{
              preview: "rounded-none bg-muted/70",
              preview_from: "rounded-l-(--cell-radius)",
              preview_to: "rounded-r-(--cell-radius)",
              compared: "rounded-none bg-primary/12 dark:bg-primary/25",
              compared_from: "rounded-l-(--cell-radius)",
              compared_to: "rounded-r-(--cell-radius)",
            }}
          />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-3 rounded-b-lg border-t bg-muted/50 marble-fine p-3 md:flex-row md:items-center">
        {compare && (
          <SegmentedControl
            className="w-full md:w-fit"
            render={
              <RadioGroupPrimitive
                aria-label="Compare with"
                value={comparison}
                onValueChange={setComparison}
              />
            }
          >
            {comparisons.map(({ value, label }) => (
              <SegmentedControlItem
                key={value}
                className="px-2 text-xs"
                render={<RadioPrimitive.Root value={value} />}
              >
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        <div
          aria-live="polite"
          className="flex min-w-0 flex-1 flex-col justify-center text-xs leading-5 tabular-nums md:h-10"
        >
          {shown && (
            <div className="truncate font-medium">
              {formatRange(shown, locale?.code)}
              <span className="ml-1.5 font-normal text-muted-foreground">
                {daysIn(shown)} {daysIn(shown) === 1 ? "day" : "days"}
              </span>
            </div>
          )}
          {comparedTo && (
            <div className="truncate text-primary-text">
              vs {formatRange(comparedTo, locale?.code)}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={!range}
            onClick={() => range && onApply(range, comparison)}
          >
            Apply
          </Button>
        </div>
      </div>
    </>
  )
}

export { DateRangePicker, type DateRange, type DateRangePreset }
