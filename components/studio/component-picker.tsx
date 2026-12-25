"use client"

import { useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import type { ComponentPage } from "@/lib/components"
import { Input } from "@/components/ui/input"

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
      className="flex w-72 shrink-0 flex-col border-r bg-sidebar"
    >
      <div className="flex h-14 shrink-0 items-center border-b px-4">
        <Input
          type="search"
          aria-label="Search components"
          placeholder="Search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ul className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {matches.map(({ slug, title, preview }) => (
          <li
            key={slug}
            data-active={slug === active || undefined}
            className="relative shrink-0 overflow-hidden rounded-xl border bg-card [contain-intrinsic-size:auto_10rem] [content-visibility:auto] has-focus-visible:ring-3 has-focus-visible:ring-ring/50 data-active:border-primary data-active:ring-1 data-active:ring-primary"
          >
            <div inert className="h-28 overflow-hidden bg-background p-3">
              {preview}
            </div>
            <Link
              href={`/studio/${slug}`}
              aria-current={slug === active ? "page" : undefined}
              className="block border-t px-3 py-2 text-sm font-medium outline-none after:absolute after:inset-0"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
