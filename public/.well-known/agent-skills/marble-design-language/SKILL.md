---
name: marble-design-language
description: How to build pages with Marble UI, a shadcn registry on Base UI and Tailwind v4 with a marble, glossy, keycap finish. Covers the app shell, which material each part gets, status and delta colour, charts and tables, 375px, and checking the result by screenshot. Read it before building UI with Marble components.
---

# Marble's design language

Install and API: https://marble-ui.vercel.app/llms.txt. Every component there links to its example source, and the examples are the usage docs: start from the example and change the data, not the composition. This skill covers what the examples can't show on their own: how the parts go together on a page.

## Materials

Every part is cut from one of a few materials. Pick it by what the user does with the part.

- **Page**: `marble` veining on `bg-background`. `SidebarInset` already has it; don't add a second layer inside.
- **Slab** (reads it): `bg-card shadow-slab`, with `rim` for the lit top edge. Cards, tables, popups.
- **Well** (types or chooses inside it): `shadow-well`, darker than what holds it. Inputs, tracks, trays, meters.
- **Key** (presses it): `key shadow-key` with `--face`. Only `Button`, `Toggle` and friends. Never give a non-pressable part a key.
- **Chip**: `shadow-chip`. Badges and small tags.
- **Frame**: a raised `marble-fine` tile with panels set into it as wells. For a hero or a grouped control, at most one per view.

Light falls from above, in both schemes. Depth comes from light, never from hue.

## Colour

- The neutrals are warm stone (`--tint`); the one hue is the verde `primary`. Hue means something, so don't decorate with it.
- There are no success or warning tokens. Good is `text-primary-text`, bad is `text-destructive`, and neutral is `text-muted-foreground`.
- **Colour a delta by whether the change is good, not by its direction.** First response time down 9% is good (primary). Open conversations up 12% is bad (destructive). A delta that is neither stays muted. Use an arrow for direction and colour for meaning.
- **A solid badge asks for attention.** Use `destructive` for what needs a person now, `outline` or `secondary` for routine states, and `default` for at most one healthy state per table. A column of solid badges reads as noise.

## The app shell

- Use `SidebarProvider` with `<Sidebar variant="inset" collapsible="icon">`, a `SidebarRail` and a `SidebarInset`. Copy https://raw.githubusercontent.com/DeeGeeh/marble-ui/master/examples/sidebar.tsx.
- **The top bar says where you are on the left and holds tools on the right.** Left: `SidebarTrigger`, a vertical `Separator`, then a `Breadcrumb` that ends in the page title. Right: search as an outline button with `⌘K`, then icon actions (theme, notifications). The account goes last in the top bar or in the sidebar footer. Search never replaces the breadcrumb.
- Below `md`, the search button becomes an icon button with `aria-label="Search"`, and the breadcrumb keeps only the page title.
- The sidebar header holds the workspace. The footer holds the account or a usage meter in a well. Counts go in `SidebarMenuBadge`.

## Pages

- **The page title and the content share one edge**, and the page has one gutter: the same space from the header to the content, between cards and between sections.
- Page titles and headline numbers use `font-heading`. Everything else is `font-sans`. IDs, code and timestamps you'd copy use `font-mono`.
- Cards in a row are equal in height, and a chart fills its card.
- Numbers are right-aligned with `tabular-nums`.
- Cap the width of forms and reading text. Tables and charts take the full width.

## Data

- **Charts come from the chart examples** (`area-chart`, `bar-chart`, `line-chart`, `pie-chart`, `radial-chart`): `ChartContainer`, series colours from `var(--color-<key>)`, and `chart-1` for the main series. Never hand-build bars from divs.
- Tables sit on a slab. Use `DataTable` for sorting, selection and column visibility, and plain `Table` for a short static list. An empty result gets `Empty`, not a blank table.
- A long list paginates with `Pagination`. Show the count ("1–20 of 200").

## 375px

- Stack and don't wrap. A row of controls stacks in priority order, and the primary action stays reachable.
- **Truncate the meta, keep the status.** In a list row the subtitle truncates with `min-w-0 truncate`; the status badge stays visible.
- Pagination becomes previous and next. A labelled button becomes an icon button with an `aria-label`. KPI cards go to two columns.
- Inputs stay 16px, so mobile browsers don't zoom.

## Motion

Use three curves: `ease-out` for entering and leaving, `ease-in-out` for moving on screen, `ease-drawer` for sheets. Popups take 150ms and modals 200ms. Anything driven from the keyboard doesn't animate. Loading uses `Spinner` or `Skeleton`, never a static "Loading…" label.

## Check it by looking

Screenshot every page at 1440px and 375px, in light and dark. On each screenshot check:
- edges line up and the title shares the content's edge;
- deltas and badges follow the colour rules;
- nothing wraps awkwardly, gets clipped or scrolls sideways;
- dark mode has no light block on a dark page.

Fix what you find, then take the screenshots again.
