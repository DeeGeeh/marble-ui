"use client"

import { createElement, Suspense, use, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
  DocumentTextIcon,
  HashtagIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline"
import { useFetchSearch } from "fumadocs-core/search/client"
import type { SharedProps } from "fumadocs-ui/contexts/search"

import { componentPage, componentPages, groups } from "@/lib/components"
import { examples } from "@/examples"
import { Fit } from "@/components/docs/fit"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPreview,
} from "@/components/ui/command"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Kbd } from "@/components/ui/kbd"

type Hit = { id: string; url: string; label: string; heading?: boolean }

const loaded = new Map<string, ReturnType<(typeof examples)[string]>>()

const load = (slug: string) => {
  if (!loaded.has(slug)) loaded.set(slug, examples[slug]())
  return loaded.get(slug)!
}

function Example({ slug }: { slug: string }) {
  return createElement(use(load(slug)).default)
}

const slugOf = (url: string) => url.match(/^\/components\/([^/#]+)/)?.[1]

export function SearchDialog({ open, onOpenChange }: SharedProps) {
  const router = useRouter()
  const { search, onSearchChange, isLoading, data } = useFetchSearch({
    delayMs: 200,
  })

  useEffect(() => {
    if (!open || !matchMedia("(min-width: 40rem)").matches) return
    const id = setTimeout(() => Object.keys(examples).forEach(load))
    return () => clearTimeout(id)
  }, [open])

  const sections: [string, Hit[]][] =
    search && data
      ? [
          [
            "Results",
            data.items
              .flatMap((item) => (item.type === "table" ? item.rows : [item]))
              .map((r) => ({
                id: r.id,
                url: r.url,
                label: r.content.replaceAll("`", ""),
                heading: r.type !== "page",
              })),
          ],
        ]
      : groups.map((group) => [
          group,
          componentPages
            .filter((page) => page.group === group)
            .map((page) => ({
              id: page.slug,
              url: `/components/${page.slug}`,
              label: page.title,
            })),
        ])

  const empty = !isLoading && sections.every(([, hits]) => hits.length === 0)
  const hits = new Map(
    sections.flatMap(([, h]) => h.map((hit) => [hit.id, hit]))
  )

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search"
      description="Search the docs and components"
      className="sm:max-w-3xl"
    >
      <Command shouldFilter={false} disablePointerSelection>
        <CommandInput
          value={search}
          onValueChange={onSearchChange}
          placeholder="Search components and docs…"
        />
        <CommandList className="max-h-96">
          <CommandEmpty>
            <Empty className="py-8 md:py-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <MagnifyingGlassIcon />
                </EmptyMedia>
                <EmptyTitle>No results</EmptyTitle>
                <EmptyDescription>
                  Nothing matches &ldquo;{search}&rdquo;.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </CommandEmpty>
          {sections.map(
            ([group, groupHits]) =>
              groupHits.length > 0 && (
                <CommandGroup key={group} heading={group}>
                  {groupHits.map((h) => {
                    const Icon = h.heading ? HashtagIcon : DocumentTextIcon
                    return (
                      <CommandItem
                        key={h.id}
                        value={h.id}
                        onSelect={() => {
                          router.push(h.url)
                          onOpenChange(false)
                        }}
                      >
                        {!slugOf(h.url) && (
                          <Icon className="text-muted-foreground" />
                        )}
                        <span className="truncate">{h.label}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              )
          )}
        </CommandList>
        {!empty && (
          <CommandPreview className="h-80">
            {(value) => <Preview hit={hits.get(value)} />}
          </CommandPreview>
        )}
        <div className="col-span-full -mx-1.5 mt-1.5 -mb-1.5 hidden items-center gap-4 bg-muted/50 marble-fine px-3 py-2 text-xs text-muted-foreground inset-shadow-seam-y sm:flex">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            <span className="mix-blend-multiply dark:mix-blend-plus-lighter">
              Navigate
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            <span className="mix-blend-multiply dark:mix-blend-plus-lighter">
              Open
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>esc</Kbd>
            <span className="mix-blend-multiply dark:mix-blend-plus-lighter">
              Close
            </span>
          </span>
        </div>
      </Command>
    </CommandDialog>
  )
}

function Preview({ hit }: { hit?: Hit }) {
  if (!hit) return null
  const page = componentPage(slugOf(hit.url) ?? "")
  if (!page)
    return (
      <p className="m-auto max-w-xs p-6 text-center text-sm text-muted-foreground">
        {hit.label}
      </p>
    )
  return (
    <>
      <div inert className="min-h-0 flex-1 p-6">
        <Fit key={page.slug}>
          <Suspense>
            <Example slug={page.examples[0]} />
          </Suspense>
        </Fit>
      </div>
      <div className="bg-card px-4 py-3 inset-shadow-seam-y">
        <p className="font-medium">{page.title}</p>
        <p className="line-clamp-1 text-sm text-muted-foreground">
          {page.description}
        </p>
      </div>
    </>
  )
}
