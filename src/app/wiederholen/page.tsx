import type { Metadata } from "next"

import { ReviewSession } from "@/components/learn/session/review-session"

export const metadata: Metadata = { title: "مرور" }

export default function Page() {
  return <ReviewSession />
}
