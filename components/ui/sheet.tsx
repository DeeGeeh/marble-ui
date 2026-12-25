"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { XMarkIcon } from "@heroicons/react/24/outline"

function Sheet({ ...props }: SheetPrimitive.Root.Props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: SheetPrimitive.Trigger.Props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: SheetPrimitive.Close.Props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: SheetPrimitive.Portal.Props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: SheetPrimitive.Backdrop.Props) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-overlay bg-scrim transition-opacity duration-300 ease-drawer data-ending-style:opacity-0 data-ending-style:duration-200 data-ending-style:ease-out data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "rim fixed z-overlay flex w-[calc(100%-1rem)] max-w-sm flex-col overflow-hidden rounded-2xl bg-popover marble text-sm text-popover-foreground shadow-lg transition-[translate,opacity] duration-300 ease-drawer outline-none data-ending-style:duration-200 data-ending-style:ease-out motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:opacity-0",
          "data-[side=right]:inset-y-2 data-[side=right]:right-2 data-[side=right]:mt-[env(safe-area-inset-top,0px)] data-[side=right]:mb-[env(safe-area-inset-bottom,0px)] data-[side=right]:data-ending-style:translate-x-[calc(100%+0.5rem)] data-[side=right]:data-starting-style:translate-x-[calc(100%+0.5rem)]",
          "data-[side=left]:inset-y-2 data-[side=left]:left-2 data-[side=left]:mt-[env(safe-area-inset-top,0px)] data-[side=left]:mb-[env(safe-area-inset-bottom,0px)] data-[side=left]:data-ending-style:-translate-x-[calc(100%+0.5rem)] data-[side=left]:data-starting-style:-translate-x-[calc(100%+0.5rem)]",
          "data-[side=top]:inset-x-2 data-[side=top]:top-2 data-[side=top]:max-h-[calc(100%-1rem)] data-[side=top]:w-auto data-[side=top]:max-w-none data-[side=top]:data-ending-style:-translate-y-[calc(100%+0.5rem)] data-[side=top]:data-starting-style:-translate-y-[calc(100%+0.5rem)]",
          "data-[side=bottom]:inset-x-2 data-[side=bottom]:bottom-2 data-[side=bottom]:max-h-[calc(100%-1rem)] data-[side=bottom]:w-auto data-[side=bottom]:max-w-none data-[side=bottom]:data-ending-style:translate-y-[calc(100%+0.5rem)] data-[side=bottom]:data-starting-style:translate-y-[calc(100%+0.5rem)]",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3 hover:shadow-chip"
                size="icon-sm"
              />
            }
          >
            <XMarkIcon />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4 pr-12", className)}
      {...props}
    />
  )
}

function SheetBody({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ScrollArea>) {
  return (
    <ScrollArea
      data-slot="sheet-body"
      className={cn("min-h-0 flex-1", className)}
      {...props}
    >
      <div className="px-4 pb-4">{children}</div>
    </ScrollArea>
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "mt-auto flex flex-col-reverse gap-2 bg-muted/50 marble-fine p-4 inset-shadow-seam-y sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
