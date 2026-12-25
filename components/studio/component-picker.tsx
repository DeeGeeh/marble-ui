"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import type { ComponentPage } from "@/lib/components"
import { Input } from "@/components/ui/input"

const reveal = (item: HTMLLIElement | null) =>
  item?.scrollIntoView({ block: "nearest", inline: "nearest" })

/** A column of live previews, or a strip of names where space is tight. */
export function ComponentPicker({
  items,
}: {
  items: (Pick<ComponentPage, "slug" | "title"> & {
    preview: React.ReactNode
  })[]
}) {
  const { slug: active } = useParams<{ slug?: string }>()
  const [query, setQuery] = useState("")
  const matches = items.filter((item) =>
    item.title.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <nav
      aria-label="Components"
      className="flex shrink-0 border-b bg-sidebar lg:w-72 lg:flex-col lg:border-r lg:border-b-0"
    >
      <div className="flex h-14 w-32 shrink-0 items-center pl-4 lg:w-auto lg:border-b lg:pr-4">
        <Input
          type="search"
          aria-label="Search components"
          placeholder="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ul className="flex min-w-0 flex-1 scroll-p-4 items-center gap-2 overflow-x-auto overscroll-contain px-4 max-lg:ml-3 max-lg:no-scrollbar lg:flex-col lg:items-stretch lg:gap-3 lg:overflow-y-auto lg:py-4">
        {matches.map(({ slug, title, preview }) => (
          <li
            key={slug}
            ref={slug === active ? reveal : undefined}
            data-active={slug === active || undefined}
            className="relative shrink-0 overflow-hidden rounded-xl border bg-card transition-[scale] duration-100 ease-out active:scale-[0.97] has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:[contain-intrinsic-size:auto_10rem] lg:[content-visibility:auto] data-active:border-primary data-active:ring-1 data-active:ring-primary"
          >
            <div
              inert
              className="hidden h-28 overflow-hidden bg-background p-3 lg:block"
            >
              {preview}
            </div>
            <Link
              href={`/studio/${slug}`}
              aria-current={slug === active ? "page" : undefined}
              className="block px-3 py-2 text-sm font-medium whitespace-nowrap outline-none select-none [-webkit-touch-callout:none] after:absolute after:inset-0 lg:border-t"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
