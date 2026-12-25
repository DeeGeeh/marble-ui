"use client"

import * as React from "react"
import { ArrowPathIcon } from "@heroicons/react/24/outline"
import { useTimeout } from "usehooks-ts"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { ThinkingLoader } from "@/components/ui/thinking-loader"

const phases = [
  "Thinking",
  "Comparing 8 CRMs",
  "Reading pricing pages",
  "Writing it up",
]

function Thinking({ onAgain }: { onAgain: () => void }) {
  const [done, setDone] = React.useState(false)
  useTimeout(() => setDone(true), 9000)

  return (
    <div className="flex h-8 items-center gap-2">
      <ThinkingLoader phases={phases} done={done} />
      {done && (
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Think again"
          onClick={onAgain}
        >
          <ArrowPathIcon />
        </Button>
      )}
    </div>
  )
}

export default function ThinkingLoaderExample() {
  const [run, setRun] = React.useState(0)
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Bubble align="end">
        <BubbleContent>
          Which CRM fits a 10-person sales team best?
        </BubbleContent>
      </Bubble>
      <Thinking key={run} onAgain={() => setRun(run + 1)} />
    </div>
  )
}
