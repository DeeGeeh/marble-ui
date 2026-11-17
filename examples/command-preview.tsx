"use client"

import { useState } from "react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { Separator } from "@/components/ui/separator"

const people = {
  "Ada Lovelace": { team: "Engineering", city: "London", status: "Online" },
  "Grace Hopper": { team: "Research", city: "Arlington", status: "Away" },
  "Linus Torvalds": { team: "Kernel", city: "Portland", status: "Online" },
} as const

const isPerson = (value: string): value is keyof typeof people =>
  value in people

export default function CommandPreviewExample() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open with preview
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} className="sm:max-w-xl">
        <Command>
          <CommandInput placeholder="Find a person…" />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="People">
              {Object.keys(people).map((name) => (
                <CommandItem key={name} value={name}>
                  {name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <CommandPreview>
            {(name) => {
              if (!isPerson(name)) return null
              const { team, city, status } = people[name]
              return (
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar size="lg">
                      <AvatarFallback>
                        {name
                          .split(" ")
                          .map((part) => part[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{name}</p>
                      <p className="text-sm text-muted-foreground">{team}</p>
                    </div>
                    <Badge
                      variant={status === "Online" ? "default" : "secondary"}
                    >
                      {status}
                    </Badge>
                  </div>
                  <Separator className="my-3" />
                  <p className="text-sm text-muted-foreground">{city}</p>
                </div>
              )
            }}
          </CommandPreview>
        </Command>
      </CommandDialog>
    </>
  )
}
