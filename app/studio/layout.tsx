import type { Metadata } from "next"

import { componentTokens, tokenAliases } from "@/lib/component-tokens"
import { componentPages } from "@/lib/components"
import { examples } from "@/examples"
import { Fit } from "@/components/docs/fit"
import { SiteHeader } from "@/components/site/site-header"
import { ComponentPicker } from "@/components/studio/component-picker"
import { ThemePanel } from "@/components/studio/theme-panel"

export const metadata: Metadata = {
  title: "Studio",
  description: "Pick a component and tune the theme live, then copy the CSS.",
}

export default async function StudioLayout({
  children,
}: LayoutProps<"/studio">) {
  const items = await Promise.all(
    componentPages.map(async ({ slug, title, examples: [name] }) => {
      const { default: Example } = await examples[name]()
      return {
        slug,
        title,
        preview: (
          <div className="size-full" style={{ zoom: 0.5 }}>
            <Fit>
              <Example />
            </Fit>
          </div>
        ),
      }
    })
  )

  const aliases = await tokenAliases()
  const tokensBySlug = Object.fromEntries(
    await Promise.all(
      componentPages.map(
        async (page) =>
          [page.slug, await componentTokens(page, aliases)] as const
      )
    )
  )

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <SiteHeader />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <ComponentPicker items={items} />
        {children}
        <ThemePanel tokensBySlug={tokensBySlug} aliases={aliases} />
      </div>
    </div>
  )
}
