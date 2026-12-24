"use client"

import * as React from "react"
import {
  CircleStackIcon,
  DocumentTextIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline"
import { ToolCallGroup } from "@/components/ui/tool-call"

// How long each step takes. The failed one waits for Retry.
const steps = [
  { name: "searching", ms: 1500 },
  { name: "reading", ms: 1400 },
  { name: "failed" },
  { name: "retrying", ms: 1200 },
  { name: "querying", ms: 1500 },
  { name: "done" },
] as const

export default function ToolCallExample() {
  const [step, setStep] = React.useState(0)
  const current = steps[step]
  const ms = "ms" in current ? current.ms : undefined

  React.useEffect(() => {
    if (!ms) return
    const timer = setTimeout(() => setStep(step + 1), ms)
    return () => clearTimeout(timer)
  }, [step, ms])

  const calls: React.ComponentProps<typeof ToolCallGroup>["calls"] = [
    {
      id: "search",
      name: "search_web",
      icon: <MagnifyingGlassIcon />,
      status: step > 0 ? "success" : "running",
      summary: step > 0 ? "Found 8 CRM pricing pages" : "Searching for prices",
      args: { query: "CRM pricing for 10 seats", limit: 8 },
      result:
        step > 0
          ? { results: 8, top: "hubspot.com/pricing", region: "EU" }
          : undefined,
    },
    {
      id: "read",
      name: "fetch_page",
      icon: <DocumentTextIcon />,
      status: step > 3 ? "success" : step === 2 ? "error" : "running",
      summary: step > 3 ? "Read hubspot.com" : "Reading hubspot.com",
      args: { url: "https://hubspot.com/pricing" },
      result: step > 3 ? "Starter €15, Professional €90 per seat" : undefined,
      error: "Timed out after 8 seconds",
      onRetry: () => setStep(3),
    },
    {
      id: "deals",
      name: "list_deals",
      icon: <CircleStackIcon />,
      status: step > 4 ? "success" : "running",
      summary: step > 4 ? "Found 3 open deals" : "Looking up open deals",
      args: { status: "open" },
      result: step > 4 ? [{ id: 4821 }, { id: 4833 }, { id: 4840 }] : undefined,
    },
  ]

  return (
    <div className="min-h-80 w-full max-w-lg">
      <ToolCallGroup calls={calls.slice(0, step < 1 ? 1 : step < 4 ? 2 : 3)} />
    </div>
  )
}
