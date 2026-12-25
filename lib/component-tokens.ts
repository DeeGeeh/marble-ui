import { readFile } from "node:fs/promises"
import path from "node:path"

import type { ComponentPage } from "@/lib/components"
import { tokensIn, type TokenAlias } from "@/lib/studio"

const read = (file: string) => readFile(path.join(process.cwd(), file), "utf8")

/** Tokens the stylesheet defines as another token, such as `--chart-1: var(--primary)`. */
export async function tokenAliases(): Promise<TokenAlias[]> {
  const css = await read("app/marble.css")
  return [...css.matchAll(/^\s*--([\w-]+): var\(--([\w-]+)\);/gm)]
    .map(([, alias, token]) => ({ alias, token }))
    .filter(({ alias, token }) => alias !== `color-${token}`)
}

/** The colours in a component's own source, popups and hover states included. */
export async function componentTokens(
  page: ComponentPage,
  aliases: TokenAlias[]
) {
  const sources = await Promise.all([
    ...page.examples.map((name) => read(`examples/${name}.tsx`)),
    ...page.install.map((name) => read(`components/ui/${name}.tsx`)),
  ])
  return tokensIn(sources.join("\n"), aliases)
}
