"use client"

import * as React from "react"
import { AnimatePresence, motion, MotionConfig } from "motion/react"
import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition"
import { useIsClient } from "usehooks-ts"
import { cn } from "@/lib/utils"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  DocumentTextIcon,
  FolderIcon,
  HandRaisedIcon,
  MicrophoneIcon,
  PaperClipIcon,
  PhotoIcon,
  PlusIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  StopIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline"

const approvals = [
  {
    value: "ask",
    label: "Ask first",
    description: "Checks with you before every action",
    icon: HandRaisedIcon,
  },
  {
    value: "auto",
    label: "Approve for me",
    description: "Only asks about risky actions",
    icon: ShieldCheckIcon,
  },
  {
    value: "full",
    label: "Full access",
    description: "Never asks",
    icon: ShieldExclamationIcon,
  },
] as const

type ChatApproval = (typeof approvals)[number]["value"]

type ChatOption = { id: string; label: string; icon?: React.ReactNode }

/** An entry of the plus menu. */
type ChatAction = ChatOption & {
  description?: string
  /** Heading to list it under. */
  group?: string
  /** Makes it a toggle. */
  checked?: boolean
  onSelect: () => void
}

type ChatDraft = {
  text: string
  files: File[]
  model?: string
  approval?: ChatApproval
  folder?: string
  apps: string[]
}

const NO_FOLDER = ""
const APP_ICONS = 4

const swapIn =
  "transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-opacity starting:scale-75 starting:opacity-0 starting:blur-[2px]"

// Rows leave their fill to RowHighlight.
const ownRows =
  "**:[[role^=menuitem]]:focus:bg-transparent **:[[role^=menuitem]]:focus:bg-none **:[[role^=menuitem]]:focus:shadow-none"

const field =
  "col-start-1 row-start-1 px-3.5 pt-3.5 pb-2 text-base md:text-sm md:pointer-coarse:text-base"

const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`

function useControllable<T>(
  controlled: T | undefined,
  initial: T,
  onChange?: (value: T) => void
) {
  const [own, setOwn] = React.useState(initial)
  return [
    controlled ?? own,
    (next: T) => {
      setOwn(next)
      onChange?.(next)
    },
  ] as const
}

/** Speech to text. `live` is what's been said so far, `interim` may still change. */
function useDictation() {
  const [started, setStarted] = React.useState(false)
  const speech = useSpeechRecognition({ transcribing: started })
  const isClient = useIsClient()

  function stop() {
    setStarted(false)
    void SpeechRecognition.abortListening()
    speech.resetTranscript()
  }

  return {
    supported: isClient && speech.browserSupportsSpeechRecognition,
    blocked: !speech.isMicrophoneAvailable,
    active: started && speech.isMicrophoneAvailable,
    listening: speech.listening,
    said: speech.finalTranscript,
    interim: speech.interimTranscript,
    start: () => {
      speech.resetTranscript()
      setStarted(true)
      void SpeechRecognition.startListening({
        continuous: true,
        language: navigator.language,
      })
    },
    stop,
  }
}

function ChatComposer({
  onSend,
  busy = false,
  onStop,
  placeholder = "Ask anything",
  attach = true,
  actions = [],
  accept,
  voice = false,
  models = [],
  model: modelProp,
  defaultModel,
  onModelChange,
  approval: approvalProp,
  defaultApproval,
  onApprovalChange,
  folders = [],
  folder: folderProp,
  defaultFolder = NO_FOLDER,
  onFolderChange,
  apps = [],
  connectedApps: connectedAppsProp,
  defaultConnectedApps = [],
  onConnectedAppsChange,
  className,
  ...props
}: Omit<React.ComponentProps<"form">, "children" | "onSubmit"> & {
  onSend: (draft: ChatDraft) => void
  /** Turns Send into Stop while a reply is on its way. */
  busy?: boolean
  onStop?: () => void
  placeholder?: string
  /** Lets people add files, by button, paste or drop. */
  attach?: boolean
  /** More entries for the plus menu. */
  actions?: ChatAction[]
  /** File types to offer, as in `<input accept>`. */
  accept?: string
  /** Adds dictation, in browsers that have it. */
  voice?: boolean
  models?: ChatOption[]
  model?: string
  /** Defaults to the first model. */
  defaultModel?: string
  onModelChange?: (model: string) => void
  /** Pass this or `defaultApproval` to show the approval menu. */
  approval?: ChatApproval
  defaultApproval?: ChatApproval
  onApprovalChange?: (approval: ChatApproval) => void
  folders?: ChatOption[]
  /** An empty string means no folder. */
  folder?: string
  defaultFolder?: string
  onFolderChange?: (folder: string) => void
  apps?: ChatOption[]
  connectedApps?: string[]
  defaultConnectedApps?: string[]
  onConnectedAppsChange?: (apps: string[]) => void
}) {
  const [text, setText] = React.useState("")
  const [files, setFiles] = React.useState<File[]>([])
  const [dropping, setDropping] = React.useState(false)
  const [model, setModel] = useControllable(
    modelProp,
    defaultModel ?? "",
    onModelChange
  )
  const [approval, setApproval] = useControllable(
    approvalProp,
    defaultApproval ?? "ask",
    onApprovalChange
  )
  const [approvalPicked, setApprovalPicked] = React.useState(false)
  const [folder, setFolder] = useControllable(
    folderProp,
    defaultFolder,
    onFolderChange
  )
  const [connected, setConnected] = useControllable(
    connectedAppsProp,
    defaultConnectedApps,
    onConnectedAppsChange
  )
  const dictation = useDictation()
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const slabRef = React.useRef<HTMLDivElement>(null)
  const [folderOpen, setFolderOpen] = React.useState(false)
  // Picked in the plus menu, opened once that one has closed.
  const folderNextRef = React.useRef(false)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const hasApproval =
    approvalProp !== undefined || defaultApproval !== undefined
  const hasPlus = attach || folders.length > 0 || actions.length > 0
  const actionGroups = [
    ...new Set(actions.flatMap((action) => action.group ?? [])),
  ]
  const hasTray = folders.length > 0 || apps.length > 0
  const canSend = !busy && (text.trim() !== "" || files.length > 0)
  // The first one, until there is a choice: models can load late.
  const currentModel = models.find((m) => m.id === model) ?? models[0]
  const currentApproval =
    approvals.find((a) => a.value === approval) ?? approvals[0]

  const shownApps =
    apps.length > APP_ICONS
      ? apps
          .toSorted(
            (a, b) =>
              Number(connected.includes(b.id)) -
              Number(connected.includes(a.id))
          )
          .slice(0, APP_ICONS)
      : apps

  const menu = {
    side: "top" as const,
    className: cn(ownRows, "max-w-[min(20rem,var(--available-width))]"),
    // Back to writing after a pick. The keyboard stays on the button.
    finalFocus: (type: string) =>
      type === "mouse" ? textareaRef.current : true,
  }

  const join = (...parts: string[]) => parts.filter(Boolean).join(" ")
  const settled = join(text.trimEnd(), dictation.said)

  function addFiles(added: Iterable<File>) {
    setFiles((current) => {
      const known = new Set(current.map(fileKey))
      return [
        ...current,
        ...Array.from(added).filter((f) => !known.has(fileKey(f))),
      ]
    })
  }

  function send() {
    if (!canSend) return
    onSend({
      text: text.trim(),
      files,
      model: currentModel?.id,
      approval: hasApproval ? approval : undefined,
      folder: folder || undefined,
      apps: connected,
    })
    setText("")
    setFiles([])
  }

  function endDictation(keep: boolean) {
    if (keep) setText(join(settled, dictation.interim))
    dictation.stop()
    textareaRef.current?.focus()
  }

  return (
    <form
      data-slot="chat-composer"
      className={cn(
        "@container w-full rounded-2xl text-sm",
        hasTray && "bg-muted marble-fine shadow-well",
        className
      )}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      {...props}
    >
      <div
        ref={slabRef}
        data-dropping={dropping ? "" : undefined}
        className="rim relative flex cursor-text flex-col rounded-2xl bg-card shadow-slab transition-[box-shadow] duration-150 has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/30 data-dropping:ring-3 data-dropping:ring-ring/50"
        onMouseDown={(event) => {
          // Anywhere that isn't a control leads to the text.
          const target = event.target as HTMLElement
          if (target.closest("button, textarea, [data-slot=attachment]")) return
          event.preventDefault()
          textareaRef.current?.focus()
        }}
        onDragOver={(event) => {
          if (!attach || !event.dataTransfer.types.includes("Files")) return
          event.preventDefault()
          setDropping(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node))
            setDropping(false)
        }}
        onDrop={(event) => {
          if (!attach || !event.dataTransfer.files.length) return
          event.preventDefault()
          setDropping(false)
          addFiles(event.dataTransfer.files)
        }}
      >
        <MotionConfig
          reducedMotion="user"
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          <div
            data-open={files.length ? "" : undefined}
            className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-180 ease-out motion-reduce:transition-none data-open:grid-rows-[1fr]"
          >
            <div className="min-h-0 overflow-clip">
              <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
                <AnimatePresence mode="popLayout" initial={false}>
                  {files.map((file) => (
                    <motion.div
                      key={fileKey(file)}
                      layout="position"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="max-w-56 min-w-0"
                    >
                      <Attachment size="sm" className="w-auto">
                        <AttachmentMedia>
                          {file.type.startsWith("image/") ? (
                            <PhotoIcon />
                          ) : (
                            <DocumentTextIcon />
                          )}
                        </AttachmentMedia>
                        <AttachmentContent>
                          <AttachmentTitle title={file.name}>
                            {file.name}
                          </AttachmentTitle>
                        </AttachmentContent>
                        <AttachmentActions>
                          <AttachmentAction
                            aria-label={`Remove ${file.name}`}
                            onClick={() => {
                              setFiles(files.filter((f) => f !== file))
                              textareaRef.current?.focus()
                            }}
                          >
                            <XMarkIcon />
                          </AttachmentAction>
                        </AttachmentActions>
                      </Attachment>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </MotionConfig>

        <div className="grid max-h-56 overflow-y-auto">
          <textarea
            ref={textareaRef}
            rows={2}
            enterKeyHint={dictation.active ? "done" : undefined}
            aria-label="Message"
            placeholder={dictation.active ? "" : placeholder}
            readOnly={dictation.active}
            value={dictation.active ? join(settled, dictation.interim) : text}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => {
              if (!attach || !event.clipboardData.files.length) return
              event.preventDefault()
              addFiles(event.clipboardData.files)
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && dictation.active) {
                event.preventDefault()
                event.stopPropagation()
                endDictation(false)
              }
              if (
                event.key !== "Enter" ||
                event.shiftKey ||
                event.nativeEvent.isComposing
              )
                return
              // A touch keyboard has no Shift+Enter, so its return makes a line.
              if (
                !dictation.active &&
                matchMedia("(hover: none) and (pointer: coarse)").matches
              )
                return
              event.preventDefault()
              if (dictation.active) endDictation(true)
              else send()
            }}
            className={cn(
              field,
              "field-sizing-content resize-none bg-transparent outline-none placeholder:text-muted-foreground",
              dictation.active && "text-transparent"
            )}
          />
          {/* A field can't grey out part of its text, so this sits on top. */}
          {dictation.active && (
            <div
              aria-hidden="true"
              className={cn(
                field,
                "pointer-events-none wrap-break-word whitespace-pre-wrap"
              )}
            >
              {settled}{" "}
              <span className="text-muted-foreground">{dictation.interim}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 p-2">
          {hasPlus && (
            <DropdownMenu
              onOpenChangeComplete={(open) => {
                if (open || !folderNextRef.current) return
                folderNextRef.current = false
                setFolderOpen(true)
              }}
            >
              <DropdownMenuTrigger
                render={
                  <Button size="icon-sm" variant="ghost" aria-label="Add" />
                }
              >
                <PlusIcon />
              </DropdownMenuTrigger>
              {/* As wide as the composer, growing out of the plus. */}
              <DropdownMenuContent
                {...menu}
                anchor={slabRef}
                sideOffset={6}
                className={cn(
                  ownRows,
                  "w-(--anchor-width) overflow-hidden p-0 data-[side=bottom]:origin-top-left data-[side=top]:origin-bottom-left"
                )}
              >
                <div className="relative max-h-[min(--spacing(72),var(--available-height))] scroll-fade-y overflow-y-auto overscroll-contain p-1.5">
                  <RowHighlight />
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>Add</DropdownMenuLabel>
                    {attach && (
                      <DropdownMenuItem
                        onClick={() => fileRef.current?.click()}
                      >
                        <PaperClipIcon />
                        <ActionText label="Files" />
                      </DropdownMenuItem>
                    )}
                    {folders.length > 0 && (
                      <DropdownMenuItem
                        onClick={() => {
                          folderNextRef.current = true
                        }}
                      >
                        <FolderIcon />
                        <ActionText
                          label="Work in a folder"
                          description="Choose a folder for this chat"
                        />
                      </DropdownMenuItem>
                    )}
                    {actions
                      .filter((action) => !action.group)
                      .map((action) => (
                        <ActionItem key={action.id} action={action} />
                      ))}
                  </DropdownMenuGroup>
                  {actionGroups.map((group) => (
                    <DropdownMenuGroup key={group}>
                      <DropdownMenuLabel>{group}</DropdownMenuLabel>
                      {actions
                        .filter((action) => action.group === group)
                        .map((action) => (
                          <ActionItem key={action.id} action={action} />
                        ))}
                    </DropdownMenuGroup>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {attach && (
            <input
              ref={fileRef}
              type="file"
              hidden
              multiple
              accept={accept}
              onChange={(event) => {
                addFiles(event.target.files ?? [])
                event.target.value = ""
                textareaRef.current?.focus()
              }}
            />
          )}

          {hasApproval && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Approval: ${currentApproval.label}`}
                    className={cn(
                      approval === "full"
                        ? "text-destructive hover:text-destructive aria-expanded:text-destructive"
                        : "text-muted-foreground"
                    )}
                  />
                }
              >
                <span
                  key={approval}
                  className={cn(
                    "flex items-center gap-1",
                    // Only after a pick, not when the page loads.
                    approvalPicked &&
                      "transition-[opacity,filter] duration-200 ease-out starting:opacity-0 starting:blur-xs motion-reduce:starting:blur-none"
                  )}
                >
                  <currentApproval.icon />
                  <span className="hidden @sm:inline">
                    {currentApproval.label}
                  </span>
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent {...menu}>
                <RowHighlight />
                <DropdownMenuRadioGroup
                  value={approval}
                  onValueChange={(next: ChatApproval) => {
                    setApprovalPicked(true)
                    setApproval(next)
                  }}
                >
                  <DropdownMenuLabel>Approve actions</DropdownMenuLabel>
                  {approvals.map(
                    ({ value, label, description, icon: Icon }) => (
                      <DropdownMenuRadioItem
                        key={value}
                        value={value}
                        closeOnClick
                        className="items-start gap-2"
                      >
                        <Icon
                          className={cn(
                            "mt-0.5",
                            value === "full" && "text-destructive"
                          )}
                        />
                        <span className="flex flex-col">
                          <span
                            className={cn(
                              value === "full" && "text-destructive"
                            )}
                          >
                            {label}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {description}
                          </span>
                        </span>
                      </DropdownMenuRadioItem>
                    )
                  )}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <div className="ml-auto flex min-w-0 items-center gap-1">
            {dictation.active ? (
              <div
                key="dictating"
                className={cn(
                  "flex items-center gap-1",
                  swapIn,
                  "starting:scale-95"
                )}
              >
                <VoiceTrace moving={dictation.listening} />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Discard dictation"
                  onClick={() => endDictation(false)}
                >
                  <XMarkIcon />
                </Button>
                <Button
                  size="icon-sm"
                  aria-label="Use dictation"
                  onClick={() => endDictation(true)}
                >
                  <CheckIcon />
                </Button>
              </div>
            ) : (
              <>
                {currentModel && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Model: ${currentModel.label}`}
                          className="min-w-0 shrink"
                        />
                      }
                    >
                      <span className="truncate">{currentModel.label}</span>
                      <ChevronDownIcon
                        data-icon="inline-end"
                        className="text-muted-foreground"
                      />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent {...menu} align="end">
                      <RowHighlight />
                      <DropdownMenuRadioGroup
                        value={currentModel.id}
                        onValueChange={setModel}
                      >
                        {models.map(({ id, label, icon }) => (
                          <DropdownMenuRadioItem
                            key={id}
                            value={id}
                            closeOnClick
                          >
                            {icon}
                            <span className="min-w-0 truncate">{label}</span>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                {voice && dictation.supported && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Dictate"
                    disabledReason={
                      dictation.blocked ? "Microphone is blocked" : undefined
                    }
                    onClick={() => {
                      dictation.start()
                      textareaRef.current?.focus()
                    }}
                  >
                    <MicrophoneIcon />
                  </Button>
                )}
              </>
            )}
            {(busy || !dictation.active) && (
              <Button
                // Its own button, so a late click on Stop can't send.
                key={String(busy)}
                type={busy ? "button" : "submit"}
                size="icon-sm"
                variant={busy ? "secondary" : "default"}
                aria-label={busy ? "Stop" : "Send"}
                disabled={!busy && !canSend}
                onClick={
                  busy
                    ? () => {
                        textareaRef.current?.focus()
                        onStop?.()
                      }
                    : undefined
                }
              >
                <span className={swapIn}>
                  {busy ? <StopIcon /> : <ArrowUpIcon />}
                </span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {hasTray && (
        <div className="flex items-center justify-between gap-2 p-1.5">
          {folders.length > 0 && (
            <DropdownMenu open={folderOpen} onOpenChange={setFolderOpen}>
              <DropdownMenuTrigger
                render={
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-w-0 shrink text-muted-foreground hover:bg-foreground/5 aria-expanded:bg-foreground/5"
                  />
                }
              >
                <FolderIcon />
                <span className="truncate">
                  {folders.find((f) => f.id === folder)?.label ??
                    "Work in a folder"}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent {...menu}>
                <RowHighlight />
                <DropdownMenuRadioGroup
                  value={folder}
                  onValueChange={setFolder}
                >
                  {folders.map(({ id, label, icon }) => (
                    <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                      {icon ?? <FolderIcon />}
                      <span className="min-w-0 truncate">{label}</span>
                    </DropdownMenuRadioItem>
                  ))}
                  {folder && (
                    <DropdownMenuRadioItem value={NO_FOLDER} closeOnClick>
                      <XMarkIcon />
                      No folder
                    </DropdownMenuRadioItem>
                  )}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {apps.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto text-muted-foreground hover:bg-foreground/5 aria-expanded:bg-foreground/5"
                  />
                }
              >
                {connected.length ? "Apps" : "Connect apps"}
                <span className="ml-1 flex items-center gap-1.5">
                  {shownApps.map(({ id, icon }) => (
                    <span
                      key={id}
                      data-connected={connected.includes(id) ? "" : undefined}
                      className="opacity-35 grayscale transition-[opacity,filter] duration-200 ease-out data-connected:opacity-100 data-connected:grayscale-0"
                    >
                      {icon}
                    </span>
                  ))}
                  {apps.length > shownApps.length && (
                    <span className="text-xs tabular-nums">
                      +{apps.length - shownApps.length}
                    </span>
                  )}
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent {...menu} align="end">
                <RowHighlight />
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Apps</DropdownMenuLabel>
                  {apps.map(({ id, label, icon }) => (
                    <DropdownMenuCheckboxItem
                      key={id}
                      checked={connected.includes(id)}
                      onCheckedChange={(checked) =>
                        setConnected(
                          checked
                            ? [...connected, id]
                            : connected.filter((app) => app !== id)
                        )
                      }
                    >
                      {icon}
                      <span className="min-w-0 truncate">{label}</span>
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </form>
  )
}

/**
 * One fill that glides between the rows of a menu under the pointer, and jumps
 * for the keyboard. Goes first inside the menu's scrolling element.
 */
function RowHighlight() {
  const ref = React.useRef<HTMLSpanElement>(null)

  React.useEffect(() => {
    const fill = ref.current
    const menu = fill?.closest<HTMLElement>("[role=menu]")
    if (!fill || !menu) return
    const listeners = new AbortController()
    const { signal } = listeners
    let keyed = true

    const show = (target: Element | null) => {
      const row = target?.closest<HTMLElement>("[role^=menuitem]")
      if (row) {
        // From nowhere it fades in where it is, rather than gliding there.
        fill.style.transitionProperty = keyed
          ? "none"
          : fill.style.opacity === "1"
            ? ""
            : "opacity"
        fill.style.translate = `0 ${row.offsetTop}px`
        fill.style.height = `${row.offsetHeight}px`
      }
      fill.style.opacity = row ? "1" : "0"
    }

    menu.addEventListener("keydown", () => (keyed = true), {
      capture: true,
      signal,
    })
    menu.addEventListener("pointermove", () => (keyed = false), {
      capture: true,
      signal,
    })
    menu.addEventListener("focusin", (event) => show(event.target as Element), {
      signal,
    })
    show(document.activeElement)
    return () => listeners.abort()
  }, [])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none absolute inset-x-1.5 top-0 rounded-lg bg-accent gloss shadow-chip transition-[translate,height,opacity] duration-150 ease-out motion-reduce:transition-opacity"
    />
  )
}

function ActionText({
  label,
  description,
}: Omit<ChatAction, "id" | "onSelect">) {
  return (
    <>
      <span className="shrink-0">{label}</span>
      {description && (
        <span className="min-w-0 truncate text-muted-foreground">
          {description}
        </span>
      )}
    </>
  )
}

function ActionItem({ action }: { action: ChatAction }) {
  const { icon, checked, onSelect } = action
  if (checked === undefined)
    return (
      <DropdownMenuItem onClick={onSelect}>
        {icon}
        <ActionText {...action} />
      </DropdownMenuItem>
    )
  return (
    <DropdownMenuCheckboxItem
      checked={checked}
      onCheckedChange={onSelect}
      closeOnClick
    >
      {icon}
      <ActionText {...action} />
    </DropdownMenuCheckboxItem>
  )
}

/** A row of beads that ripples while the microphone is on. */
function VoiceTrace({ moving }: { moving: boolean }) {
  return (
    <span
      role="status"
      aria-label="Listening"
      className="mr-1.5 flex h-4 items-center gap-0.75 text-primary-text"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          style={{ animationDelay: `${i * -140}ms` }}
          className={cn(
            "h-full w-0.75 scale-y-20 rounded-full bg-current opacity-50",
            moving && "animate-voice motion-reduce:animate-none"
          )}
        />
      ))}
    </span>
  )
}

export {
  ChatComposer,
  type ChatAction,
  type ChatApproval,
  type ChatDraft,
  type ChatOption,
}
