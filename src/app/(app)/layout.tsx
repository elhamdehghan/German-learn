import { AppShell } from "@/components/learn/app-shell"

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
