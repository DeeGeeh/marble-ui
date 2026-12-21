import {
  BellIcon,
  ChartBarIcon,
  ChatBubbleLeftRightIcon,
  Cog6ToothIcon,
  MagnifyingGlassIcon,
} from "@heroicons/react/24/outline"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"

const nav = [
  { title: "Overview", icon: ChartBarIcon },
  { title: "Conversations", icon: ChatBubbleLeftRightIcon, badge: 12 },
  { title: "Settings", icon: Cog6ToothIcon },
]

// The app shell: an inset sidebar, and a top bar with where you are on the left
// and search, notifications and the account on the right.
export default function SidebarExample() {
  return (
    // transform-gpu keeps the fixed sidebar inside the preview; an app doesn't need the wrapper.
    <div className="w-full transform-gpu overflow-hidden rounded-2xl border">
      <SidebarProvider className="min-h-112">
        <Sidebar variant="inset" collapsible="icon" className="h-full">
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-heading text-primary-foreground">
                    H
                  </span>
                  <span className="truncate font-medium">Helm</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarMenu>
                {nav.map((item, index) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      isActive={index === 1}
                      tooltip={item.title}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton>
                  <Avatar className="size-6">
                    <AvatarFallback>MO</AvatarFallback>
                  </Avatar>
                  <span className="truncate">Maya Okafor</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger />
            <Separator
              orientation="vertical"
              className="data-vertical:h-4 data-vertical:self-center"
            />
            <Breadcrumb>
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="hidden md:inline-flex">
                  <BreadcrumbLink href="#">Workspace</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:inline-flex" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Conversations</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                className="hidden w-48 justify-start md:inline-flex"
              >
                <MagnifyingGlassIcon />
                <span className="text-muted-foreground">Search…</span>
                <KbdGroup className="ml-auto">
                  <Kbd>⌘</Kbd>
                  <Kbd>K</Kbd>
                </KbdGroup>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Search"
                className="md:hidden"
              >
                <MagnifyingGlassIcon />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="Notifications">
                <BellIcon />
              </Button>
            </div>
          </header>
          <div className="grid flex-1 auto-rows-min gap-4 p-4 md:grid-cols-3">
            {["Open", "First response", "Resolved by AI"].map((label) => (
              <div
                key={label}
                className="h-24 rounded-xl bg-card shadow-slab"
              />
            ))}
            <div className="h-48 rounded-xl bg-card shadow-slab md:col-span-3" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
