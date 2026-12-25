import type { Metadata } from "next"

import { Guide } from "@/components/learn/guide"

export const metadata: Metadata = { title: "راهنما" }

export default function Page() {
  return <Guide />
}
