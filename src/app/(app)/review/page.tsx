import type { Metadata } from "next"

import { Review } from "@/components/learn/review"

export const metadata: Metadata = { title: "مرور" }

export default function Page() {
  return <Review />
}
