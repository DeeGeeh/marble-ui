import { notFound } from "next/navigation"

import { componentPage, componentPages } from "@/lib/components"
import { canvasId } from "@/lib/studio"
import { examples } from "@/examples"

export default async function StudioCanvas(props: PageProps<"/studio/[slug]">) {
  const page = componentPage((await props.params).slug)
  if (!page) notFound()
  const demos = await Promise.all(
    page.examples.map(async (name) => {
      const { default: Example } = await examples[name]()
      return { name, Example }
    })
  )

  return (
    <main
      id={canvasId}
      className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain"
    >
      <h1 className="sr-only">{page.title}</h1>
      <div className="flex min-h-full flex-col items-center justify-center gap-10 p-4 lg:p-10">
        {demos.map(({ name, Example }) => (
          <div
            key={name}
            className="flex w-full flex-col items-center justify-center gap-4"
          >
            <Example />
          </div>
        ))}
      </div>
    </main>
  )
}

export function generateStaticParams() {
  return componentPages.map((page) => ({ slug: page.slug }))
}
