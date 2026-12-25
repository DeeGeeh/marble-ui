"use client"

import * as React from "react"
import {
  DocumentTextIcon,
  ListBulletIcon,
  PencilIcon,
  SparklesIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline"
import {
  SiClaude,
  SiGmail,
  SiGooglegemini,
  SiLinear,
  SiNotion,
} from "@icons-pack/react-simple-icons"
import { useTimeout } from "usehooks-ts"
import { ChatComposer } from "@/components/ui/chat-composer"

const models = [
  { id: "auto", label: "Auto", icon: <SparklesIcon /> },
  { id: "opus", label: "Claude Opus 5.6", icon: <SiClaude color="default" /> },
  {
    id: "sonnet",
    label: "Claude Sonnet 5.6",
    icon: <SiClaude color="default" />,
  },
  { id: "gemini", label: "Gemini", icon: <SiGooglegemini color="default" /> },
]

const folders = [
  { id: "q3", label: "Q3 campaign" },
  { id: "brand", label: "Brand assets" },
  { id: "hiring", label: "Hiring" },
]

const apps = [
  { id: "gmail", label: "Gmail", icon: <SiGmail color="default" /> },
  { id: "linear", label: "Linear", icon: <SiLinear color="default" /> },
  { id: "notion", label: "Notion", icon: <SiNotion /> },
]

export default function ChatComposerExample() {
  const [busy, setBusy] = React.useState(false)
  const [planning, setPlanning] = React.useState(false)
  useTimeout(() => setBusy(false), busy ? 3000 : null)

  return (
    <ChatComposer
      className="max-w-xl"
      onSend={() => setBusy(true)}
      busy={busy}
      onStop={() => setBusy(false)}
      actions={[
        {
          id: "plan",
          label: "Plan mode",
          description: "Agree on a plan before it starts",
          icon: <ListBulletIcon />,
          checked: planning,
          onSelect: () => setPlanning(!planning),
        },
        {
          id: "draw",
          label: "Draw",
          description: "Sketch what you mean",
          icon: <PencilIcon />,
          onSelect: () => {},
        },
        {
          id: "documents",
          group: "Plugins",
          label: "Documents",
          description: "Create and edit documents",
          icon: <DocumentTextIcon />,
          onSelect: () => {},
        },
        {
          id: "sheets",
          group: "Plugins",
          label: "Spreadsheets",
          description: "Read and build spreadsheets",
          icon: <TableCellsIcon />,
          onSelect: () => {},
        },
      ]}
      voice
      models={models}
      defaultApproval="ask"
      folders={folders}
      apps={apps}
      defaultConnectedApps={["gmail"]}
    />
  )
}
