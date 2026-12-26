"use client"

import { SpeakerIcon } from "@/components/learn/icons"
import { Button } from "@/components/ui/button"
import { play, stop, usePlaying } from "@/lib/learn/audio"
import { cn } from "@/lib/utils"

/** Small speaker next to a word or sentence. */
export function AudioButton({ clip, label = "پخش تلفظ", className }: { clip: string; label?: string; className?: string }) {
  const active = usePlaying() === clip
  return (
    <Button
      size="icon-lg"
      variant={active ? "flat" : "ghost"}
      color="primary"
      aria-label={label}
      className={cn("shrink-0", className)}
      onClick={(event) => {
        event.stopPropagation()
        if (active) stop()
        else void play(clip)
      }}
    >
      <SpeakerIcon className="size-6" />
    </Button>
  )
}

/** The big player of a listening question: normal and slow. */
export function ListenPad({ clip }: { clip: string }) {
  const active = usePlaying() === clip
  return (
    <div className="flex items-center justify-center gap-3">
      <Button
        color="primary"
        size="xl"
        className="min-w-36"
        aria-label="پخش دوباره"
        data-active={active}
        onClick={() => void play(clip)}
      >
        <SpeakerIcon className={cn("size-7", active && "animate-pulse")} />
        پخش
      </Button>
      <Button variant="flat" color="primary" size="xl" onClick={() => void play(clip, 0.75)}>
        آهسته
      </Button>
    </div>
  )
}
