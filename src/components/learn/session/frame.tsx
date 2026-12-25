"use client"

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Body of one session screen. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <main className={cn("mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-4 pb-8", className)}>
      {children}
    </main>
  )
}

/** Bar under a screen; it keeps the main button in reach of the thumb. */
export function Footer({ children, tone }: { children: ReactNode; tone?: "success" | "destructive" | "neutral" }) {
  return (
    <footer
      className={cn(
        "sticky bottom-0 z-10 border-t",
        tone === "success" && "border-success-subtle bg-success-subtle text-success-subtle-foreground",
        tone === "destructive" && "border-destructive-subtle bg-destructive-subtle text-destructive-subtle-foreground",
        (!tone || tone === "neutral") && "border-border-subtle bg-background",
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-xl flex-col gap-3 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]",
          tone && "animate-screen",
        )}
      >
        {children}
      </div>
    </footer>
  )
}

export function Ask({ children }: { children: ReactNode }) {
  return <h1 className="text-xl leading-snug font-bold">{children}</h1>
}
