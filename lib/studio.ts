import { clampChroma, converter, formatHex } from "culori"

export const canvasId = "studio-canvas"

/** Theme-wide numbers. Defaults are read from the stylesheet, so none live here. */
export const dials = [
  { name: "hue", label: "Hue", min: 0, max: 360, step: 1, unit: "" },
  { name: "chroma", label: "Chroma", min: 0, max: 0.3, step: 0.005, unit: "" },
  { name: "tint", label: "Tint", min: 0, max: 360, step: 1, unit: "" },
  { name: "radius", label: "Radius", min: 0, max: 2, step: 0.05, unit: "rem" },
] as const

/** Colours that marble.css sets separately for light and dark. */
export const tokenGroups = {
  Surfaces: ["background", "card", "popover", "muted", "secondary", "sidebar"],
  Text: ["foreground", "muted-foreground", "primary-text"],
  Accent: ["primary", "primary-foreground", "accent", "ring"],
  Lines: ["border", "input"],
  Destructive: ["destructive", "destructive-solid"],
  Charts: ["chart-2", "chart-3", "chart-4", "chart-5"],
} as const

export type Dial = (typeof dials)[number]
export type Token = (typeof tokenGroups)[keyof typeof tokenGroups][number]
export type Mode = "light" | "dark"

export type TokenAlias = { alias: string; token: string }

/** `bg-card`, `var(--card)` and `--card:` all name the card token. */
const names = (code: string, token: string) =>
  new RegExp(`(?:[a-z]-|--)${token}(?![\\w-])`).test(code)

/** A bare `border` or `border-b` takes the border token, unless its class list picks a colour. */
const hasDefaultBorder = (code: string) =>
  (code.match(/"[^"\n]*"/g) ?? []).some((literal) => {
    const classes = literal.slice(1, -1).split(" ")
    return (
      classes.some((name) => /^border(-[xytrbl])?$/.test(name)) &&
      !classes.some((name) =>
        /^border-(?!dashed|dotted|solid)([a-z]{2,}|\[)/.test(name)
      )
    )
  })

/** The theme colours that source code or rendered markup is drawn with. */
export function tokensIn(source: string, aliases: TokenAlias[]): Token[] {
  // Every control carries error colours; they only count where an error shows.
  const code = source.replace(/[^\s"]*aria-invalid[^\s"]*:[^\s"]+/g, "")
  return Object.values(tokenGroups)
    .flat()
    .filter(
      (token) =>
        // Text inherits the foreground without naming it.
        token === "foreground" ||
        names(code, token) ||
        aliases.some(
          (item) => item.token === token && names(code, item.alias)
        ) ||
        (token === "border" && hasDefaultBorder(code))
    )
}

export type ThemeEdits = {
  dials: Partial<Record<Dial["name"], string>>
  /** What each edited token was before its first edit, so channels can go back. */
  originals?: Partial<Record<Mode, Partial<Record<Token, string>>>>
} & Record<Mode, Partial<Record<Token, string>>>

export const noEdits: ThemeEdits = { dials: {}, light: {}, dark: {} }

export const channels = [
  { name: "l", label: "Lightness", min: 0, max: 1, step: 0.005 },
  { name: "c", label: "Chroma", min: 0, max: 0.3, step: 0.001 },
  { name: "h", label: "Hue", min: 0, max: 360, step: 1 },
  { name: "a", label: "Alpha", min: 0, max: 1, step: 0.01 },
] as const

export type Oklch = Record<(typeof channels)[number]["name"], number>

const toOklch = converter("oklch")
const round = (value: number, digits: number) => Number(value.toFixed(digits))

/** Reads any CSS colour. Greys have no hue of their own, so they come back as 0. */
export function parseColor(css: string): Oklch | undefined {
  const color = toOklch(css)
  return (
    color && {
      l: round(color.l, 4),
      c: round(color.c, 4),
      h: round(color.h ?? 0, 2),
      a: round(color.alpha ?? 1, 3),
    }
  )
}

/** The nearest hex a screen can show, without the alpha. */
export const toHex = ({ l, c, h }: Oklch) =>
  formatHex(clampChroma({ mode: "oklch", l, c, h }, "oklch"))

/** Applies a typed or picked colour, keeping the alpha when the text has none and the hue on greys. */
export function withColor(current: Oklch, css: string): Oklch | undefined {
  const next = parseColor(css)
  return (
    next && {
      ...next,
      h: next.c === 0 ? current.h : next.h,
      a: next.a === 1 ? current.a : next.a,
    }
  )
}

export const formatOklch = ({ l, c, h, a }: Oklch) =>
  `oklch(${l} ${c} ${h}${a < 1 ? ` / ${a}` : ""})`

/** The slider track for one channel, with the other channels held in place. */
export function channelGradient(
  color: Oklch,
  { name, min, max }: (typeof channels)[number]
) {
  const from = formatOklch({ ...color, a: 1, [name]: min })
  const to = formatOklch({ ...color, a: 1, [name]: max })
  return `linear-gradient(to right in oklch${name === "h" ? " longer hue" : ""}, ${from}, ${to})`
}

function rule(selector: string, vars: Record<string, string>) {
  const lines = Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`)
  return lines.length > 0 ? `${selector} {\n${lines.join("\n")}\n}\n` : ""
}

/** Without this, every colour on the page trails a dragged slider by its own transition. */
export const instantWhileDragging = `:root:has(#theme-panel .react-colorful:active, #theme-panel [data-dragging]) {
  &, *, *::before, *::after { transition: none !important; }
}
`

/** Outranks marble.css, and keeps light edits out of dark mode. */
export const liveCss = ({ dials, light, dark }: ThemeEdits) =>
  rule(":root:root", dials) +
  rule(":root:not(.dark)", light) +
  rule(":root.dark", dark)

/** The same edits, to paste at the end of an app's stylesheet. */
export const exportCss = ({ dials, light, dark }: ThemeEdits) =>
  rule(":root", dials) + rule(":root:not(.dark)", light) + rule(".dark", dark)
