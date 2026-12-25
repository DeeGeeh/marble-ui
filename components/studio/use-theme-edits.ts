"use client"

import { useCallback, useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { useLocalStorage } from "usehooks-ts"

import {
  canvasId,
  noEdits,
  tokensIn,
  type Dial,
  type Mode,
  type ThemeEdits,
  type Token,
  type TokenAlias,
} from "@/lib/studio"

export function useThemeEdits() {
  const { resolvedTheme, setTheme } = useTheme()
  const mode: Mode = resolvedTheme === "dark" ? "dark" : "light"
  const [edits, setEdits, reset] = useLocalStorage<ThemeEdits>(
    "marble:studio",
    noEdits,
    { initializeWithValue: false }
  )

  const setToken = useCallback(
    (token: Token, color: string, original: string) =>
      setEdits((prev) => ({
        ...prev,
        [mode]: { ...prev[mode], [token]: color },
        originals: prev[mode][token]
          ? prev.originals
          : {
              ...prev.originals,
              [mode]: { ...prev.originals?.[mode], [token]: original },
            },
      })),
    [mode, setEdits]
  )
  const resetToken = useCallback(
    (token: Token) =>
      setEdits((prev) => {
        const colors = { ...prev[mode] }
        delete colors[token]
        return { ...prev, [mode]: colors }
      }),
    [mode, setEdits]
  )

  return {
    edits,
    mode,
    reset,
    setToken,
    resetToken,
    toggleMode: () => setTheme(mode === "dark" ? "light" : "dark"),
    setDial: ({ name, unit }: Dial, value: number) =>
      setEdits((prev) => ({
        ...prev,
        dials: { ...prev.dials, [name]: `${value}${unit}` },
      })),
    resetDial: ({ name }: Dial) =>
      setEdits((prev) => {
        const dials = { ...prev.dials }
        delete dials[name]
        return { ...prev, dials }
      }),
  }
}

export const liveStyleId = "studio-theme"

function onThemeChange(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributeFilter: ["class"] })
  const style = document.getElementById(liveStyleId)
  if (style)
    observer.observe(style, {
      childList: true,
      characterData: true,
      subtree: true,
    })
  return () => observer.disconnect()
}

/** Reads a value the stylesheet resolved, again whenever the theme changes. */
export const useStylesheet = (read: () => string) =>
  useSyncExternalStore(onThemeChange, read, () => "")

function onCanvasChange(notify: () => void) {
  const observer = new MutationObserver(notify)
  // The canvas is replaced on navigation, so watch from its stable parent.
  const parent = document.getElementById(canvasId)?.parentElement
  if (parent) observer.observe(parent, { childList: true, subtree: true })
  return () => observer.disconnect()
}

/** The theme colours of whatever the canvas is showing right now. */
export function useCanvasTokens(aliases: TokenAlias[]) {
  const tokens = useSyncExternalStore(
    onCanvasChange,
    () =>
      tokensIn(
        document.getElementById(canvasId)?.innerHTML ?? "",
        aliases
      ).join(" "),
    () => ""
  )
  return tokens.split(" ")
}
