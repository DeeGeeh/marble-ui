import { readdirSync } from "node:fs"

import { componentPages, groups } from "@/lib/components"
import { addCommand, shadcnCommand, site } from "@/lib/site"
import { source } from "@/lib/source"

export const dynamic = "force-static"

const skill = `${site.url}/.well-known/agent-skills/marble-design-language/SKILL.md`

export function GET() {
  const docs = source
    .getPages()
    .filter((page) => !page.url.startsWith("/components/"))
    .map(
      (page) =>
        `- [${page.data.title}](${site.url}${page.url}): ${page.data.description}`
    )

  const paged = new Set(componentPages.map((page) => page.slug))
  const unpaged = readdirSync("components/ui")
    .map((file) => file.replace(/\.tsx$/, ""))
    .filter((name) => !paged.has(name))

  const components = groups.flatMap((group) => [
    `\n### ${group}\n`,
    ...componentPages
      .filter((page) => page.group === group)
      .map(
        (page) =>
          `- [${page.title}](${site.url}/components/${page.slug}): ${page.description} Example: ${page.examples
            .map((name) => `${site.raw}/examples/${name}.tsx`)
            .join(", ")}`
      ),
  ])

  const body = `# ${site.name}

> ${site.tagline} A shadcn registry on Base UI, Tailwind v4 and Next.js.

Read the design language skill before building a page: ${skill}

The examples are the usage docs. Each component links to its example source; copy the composition from there.

## Install

1. \`${shadcnCommand("init --base base")}\` (Base UI, Tailwind v4)
2. \`${addCommand(["marble-kit"])} --yes\` (theme and every component)
3. Load Geist, Geist Mono and Bricolage Grotesque as \`--font-sans\`, \`--font-mono\` and \`--font-display\`, and wrap the app in \`<ThemeProvider>\`, \`<TooltipProvider>\` and \`<Toaster>\`. Copy ${site.raw}/content/docs/installation.mdx.

## Docs

${docs.join("\n")}
- [Design language](${skill}): how Marble pages are laid out, which material each part gets, and how to check the result.

## Components
${components.join("\n")}

### Without a page yet

${unpaged.map((name) => `- ${name}: ${site.raw}/components/ui/${name}.tsx`).join("\n")}
`

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  })
}
