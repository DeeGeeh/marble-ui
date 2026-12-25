"use client"

import { useState } from "react"
import { HexColorPicker } from "react-colorful"

import { toHex, withColor, type Oklch } from "@/lib/studio"
import { Input } from "@/components/ui/input"

/** Pick a colour by eye, or paste any CSS colour. */
export function ColorPicker({
  color,
  onChange,
}: {
  color: Oklch
  onChange: (color: Oklch) => void
}) {
  const [draft, setDraft] = useState<string>()
  const hex = toHex(color)
  const pick = (css: string) => {
    const next = withColor(color, css)
    if (next) onChange(next)
  }

  return (
    <>
      <HexColorPicker
        color={hex}
        onChange={pick}
        className="h-52! w-full! gap-4 [&_.react-colorful\_\_hue]:h-2! [&_.react-colorful\_\_hue]:rounded-full! [&_.react-colorful\_\_pointer]:size-5! [&_.react-colorful\_\_saturation]:rounded-lg! [&_.react-colorful\_\_saturation]:border-b-0!"
      />
      <Input
        aria-label="CSS colour"
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        enterKeyHint="done"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        className="font-mono"
        value={draft ?? hex}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setDraft(event.target.value)
          pick(event.target.value)
        }}
        onBlur={() => setDraft(undefined)}
      />
    </>
  )
}
