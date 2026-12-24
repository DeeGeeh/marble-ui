"use client"

import * as React from "react"
import { Collapsible as CollapsiblePrimitive } from "@base-ui/react/collapsible"
import { useInterval } from "usehooks-ts"
import { cn } from "@/lib/utils"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  ArrowTurnDownLeftIcon,
  CheckIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline"

type ApprovalStatus = "pending" | "approved" | "denied"

const LAST_CALL_SECONDS = 10

const riskVariants = {
  low: "outline",
  medium: "secondary",
  high: "destructive",
} as const

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`

const panel =
  "h-(--collapsible-panel-height) transition-[height,opacity,filter] duration-240 ease-out group-data-instant/approval:duration-0 data-ending-style:h-0 data-ending-style:overflow-clip data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:overflow-clip data-starting-style:opacity-0 motion-reduce:transition-opacity"

function ApprovalCard({
  title,
  description,
  icon,
  risk,
  details,
  preview,
  actions = "card",
  allowAlways = false,
  expiresIn,
  status: statusProp,
  defaultStatus = "pending",
  onApprove,
  onDeny,
  onEdit,
  className,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<"div">, "title" | "children"> & {
  /** The action, as a short command: "Refund Nora Lind". */
  title: string
  /** One line of context under the title. */
  description?: React.ReactNode
  icon?: React.ReactNode
  /** How much is at stake. Leave out to hide the badge. */
  risk?: keyof typeof riskVariants
  /** The values that matter: amount, recipient, target. */
  details?: { label: string; value: React.ReactNode }[]
  /** Anything richer than label and value, shown above the details. */
  preview?: React.ReactNode
  /** Buttons inside the card, or on a tray under it. */
  actions?: "card" | "tray"
  /** Offer an "Always allow this action" checkbox. */
  allowAlways?: boolean
  /** Seconds until the request is denied. Pauses while the card is hovered, has keyboard focus or is in a hidden tab. */
  expiresIn?: number
  /** Controlled status. */
  status?: ApprovalStatus
  defaultStatus?: ApprovalStatus
  /** Return a promise to lock the card until it settles. A rejection keeps the request pending. */
  onApprove?: (options: { always: boolean }) => void | Promise<unknown>
  /** Works like `onApprove`. Called once with "timeout" when the time runs out. */
  onDeny?: (options: { reason: "user" | "timeout" }) => void | Promise<unknown>
  /** Adds an Edit button. */
  onEdit?: () => void
}) {
  const id = React.useId()
  const [innerStatus, setInnerStatus] = React.useState(defaultStatus)
  const [phase, setPhase] = React.useState<
    "idle" | "approving" | "denying" | "failed"
  >("idle")
  const [always, setAlways] = React.useState(false)
  const [remaining, setRemaining] = React.useState(expiresIn ?? 0)
  const [expired, setExpired] = React.useState(false)
  // Shortcuts are used all day, so they skip the animation.
  const [instant, setInstant] = React.useState(false)
  const [held, setHeld] = React.useState({ pointer: false, focus: false })
  const hasFocus = React.useRef(false)
  const rowRef = React.useRef<HTMLDivElement>(null)

  const status = statusProp ?? innerStatus
  const pending = status === "pending"
  const busy = phase === "approving" || phase === "denying"
  // Out of time, but a controlled status hasn't caught up yet.
  const locked = busy || (pending && expired)
  const expires = expiresIn !== undefined
  const outcome =
    status === "approved" ? "Approved" : expired ? "Expired" : "Denied"

  async function settle(
    next: "approved" | "denied",
    run: () => void | Promise<unknown>,
    viaKeyboard: boolean
  ) {
    if (!pending || locked) return
    setInstant(viaKeyboard)
    setPhase(next === "approved" ? "approving" : "denying")
    try {
      await run()
      setInnerStatus(next)
      setPhase("idle")
    } catch {
      setExpired(false)
      setPhase("failed")
    }
  }

  const approve = (viaKeyboard: boolean) =>
    settle("approved", () => onApprove?.({ always }), viaKeyboard)

  function deny(reason: "user" | "timeout", viaKeyboard = false) {
    setExpired(reason === "timeout")
    return settle("denied", () => onDeny?.({ reason }), viaKeyboard)
  }

  useInterval(
    () => {
      if (document.hidden) return
      setRemaining(remaining - 1)
      if (remaining === 1) deny("timeout")
    },
    remaining > 0 && pending && !busy && !held.pointer && !held.focus
      ? 1000
      : null
  )

  // The buttons are gone once it's decided; don't drop keyboard focus.
  React.useEffect(() => {
    if (!pending && hasFocus.current)
      rowRef.current?.focus({ preventScroll: true })
  }, [pending])

  const footer = (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2.5",
        actions === "card"
          ? "mt-4 pt-3.5 inset-shadow-seam-y"
          : "px-3 pt-3 pb-2"
      )}
    >
      {allowAlways && (
        <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
          <Checkbox
            checked={always}
            onCheckedChange={setAlways}
            disabled={locked}
          />
          Always allow this action
        </label>
      )}
      {phase === "failed" && (
        <span className="text-destructive">Failed, try again</span>
      )}
      {expires && (
        <span
          id={`${id}-expiry`}
          className={cn(
            "text-muted-foreground tabular-nums",
            remaining <= LAST_CALL_SECONDS && "text-destructive"
          )}
        >
          {remaining > 0 ? `Expires in ${clock(remaining)}` : "Expired"}
        </span>
      )}
      <div className="ml-auto flex gap-1.5 @max-sm/approval:w-full @max-sm/approval:*:flex-1">
        {onEdit && (
          <Button variant="ghost" onClick={onEdit} disabled={locked}>
            Edit
          </Button>
        )}
        <Button
          variant="ghost"
          loading={phase === "denying"}
          disabled={locked}
          focusableWhenDisabled
          onClick={(event) => deny("user", event.detail === 0)}
        >
          Deny
        </Button>
        <Button
          aria-keyshortcuts="Meta+Enter Control+Enter"
          loading={phase === "approving"}
          disabled={locked}
          focusableWhenDisabled
          onClick={(event) => approve(event.detail === 0)}
        >
          Approve
          <SubmitHint />
        </Button>
      </div>
    </div>
  )

  return (
    <div
      data-slot="approval-card"
      data-status={status}
      data-instant={instant ? "" : undefined}
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={
        cn(
          pending && description && `${id}-description`,
          pending && expires && `${id}-expiry`
        ) || undefined
      }
      aria-busy={busy || undefined}
      className={cn(
        "group/approval @container/approval w-full text-sm",
        className
      )}
      onPointerEnter={() => setHeld((h) => ({ ...h, pointer: true }))}
      onPointerLeave={() => setHeld((h) => ({ ...h, pointer: false }))}
      onFocus={(event) => {
        hasFocus.current = true
        // A click leaves focus behind; only the keyboard means someone's here.
        const focus = event.target.matches(":focus-visible")
        setHeld((h) => ({ ...h, focus }))
      }}
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return
        hasFocus.current = false
        setHeld((h) => ({ ...h, focus: false }))
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.defaultPrevented || !pending) return
        if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return
        // Keep the focused button from clicking too.
        event.preventDefault()
        event.stopPropagation()
        approve(true)
      }}
      {...props}
    >
      <CollapsiblePrimitive.Root open={!pending}>
        <CollapsiblePrimitive.Panel className={panel}>
          <div
            ref={rowRef}
            tabIndex={-1}
            data-slot="approval-card-result"
            className="flex min-h-12 items-center gap-2.5 rounded-xl bg-muted px-3.5 py-3 shadow-well outline-none"
          >
            <span
              className={cn(
                "flex size-5.5 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5",
                status === "approved"
                  ? "bg-primary/15 text-primary-text"
                  : "bg-destructive/12 text-destructive"
              )}
            >
              {status === "approved" ? <CheckIcon /> : <XMarkIcon />}
            </span>
            <span
              id={pending ? undefined : `${id}-title`}
              className="min-w-0 flex-1 font-medium wrap-anywhere"
            >
              {title}
            </span>
            <span className="shrink-0 text-muted-foreground">{outcome}</span>
          </div>
        </CollapsiblePrimitive.Panel>
      </CollapsiblePrimitive.Root>

      <CollapsiblePrimitive.Root open={pending}>
        <CollapsiblePrimitive.Panel
          className={cn(panel, "data-ending-style:blur-[2px]")}
        >
          <div
            className={cn(
              actions === "tray" && "rounded-2xl bg-muted p-1 shadow-well"
            )}
          >
            <div className="rim relative rounded-xl bg-card p-4 text-card-foreground shadow-slab">
              <div className="flex items-start gap-3">
                {icon && (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted shadow-stone [&_svg:not([class*='size-'])]:size-4">
                    {icon}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div
                    id={pending ? `${id}-title` : undefined}
                    className="font-heading text-base leading-5 font-medium wrap-anywhere"
                  >
                    {title}
                  </div>
                  {description && (
                    <div
                      id={`${id}-description`}
                      className="wrap-anywhere text-muted-foreground"
                    >
                      {description}
                    </div>
                  )}
                </div>
                {risk && (
                  <Badge variant={riskVariants[risk]}>
                    <span className="capitalize">{risk}</span>
                    <span className="@max-xs/approval:sr-only">risk</span>
                  </Badge>
                )}
              </div>
              {(preview || details) && (
                <div className="mt-3.5 flex flex-col gap-3 pt-3.5 inset-shadow-seam-y">
                  {preview}
                  {details && (
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
                      {details.map(({ label, value }) => (
                        <React.Fragment key={label}>
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="wrap-anywhere tabular-nums">
                            {value}
                          </dd>
                        </React.Fragment>
                      ))}
                    </dl>
                  )}
                </div>
              )}
              {actions === "card" && footer}
            </div>
            {actions === "tray" && footer}
          </div>
        </CollapsiblePrimitive.Panel>
      </CollapsiblePrimitive.Root>

      <span role="status" className="sr-only">
        {!pending
          ? `${outcome}: ${title}`
          : phase === "failed"
            ? `Failed: ${title}`
            : ""}
      </span>
    </div>
  )
}

const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform)
const never = () => () => {}

// Only while the keyboard is in the card, since that's when it works.
function SubmitHint() {
  const apple = React.useSyncExternalStore(never, isApple, () => false)
  return (
    <KbdGroup
      aria-hidden="true"
      className="-mr-1.5 hidden *:h-5 *:min-w-5 *:px-1 group-has-focus-visible/approval:inline-flex"
    >
      <Kbd>{apple ? "⌘" : "Ctrl"}</Kbd>
      <Kbd>
        <ArrowTurnDownLeftIcon className="stroke-2" />
      </Kbd>
    </KbdGroup>
  )
}

export { ApprovalCard }
