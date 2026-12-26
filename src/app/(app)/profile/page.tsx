import type { Metadata } from "next"

import { Profile } from "@/components/learn/profile"

export const metadata: Metadata = { title: "پیشرفت و تنظیمات" }

export default function Page() {
  return <Profile />
}
