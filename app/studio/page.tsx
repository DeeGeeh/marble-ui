import { redirect } from "next/navigation"

import { componentPages } from "@/lib/components"

export default function Studio() {
  redirect(`/studio/${componentPages[0].slug}`)
}
