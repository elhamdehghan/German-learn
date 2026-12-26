import type { Metadata } from "next"

import { Words } from "@/components/learn/words"

export const metadata: Metadata = { title: "لغت" }

export default function Page() {
  return <Words />
}
