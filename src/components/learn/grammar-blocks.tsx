"use client"

import { InfoIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { Auto, De, Rich } from "@/components/learn/text"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { GrammarBlock } from "@/lib/learn/types"
import { cn } from "@/lib/utils"

export function GrammarBlocks({ blocks }: { blocks: GrammarBlock[] }) {
  return (
    <div className="flex flex-col gap-5">
      {blocks.map((block, i) => {
        switch (block.t) {
          case "p":
            return <p key={i} className="leading-loose text-muted-foreground"><Rich>{block.text}</Rich></p>
          case "n":
            return (
              <aside key={i} className="flex gap-3 rounded-xl bg-warning-subtle p-4 leading-relaxed text-warning-subtle-foreground [&_bdi]:text-current [&_strong]:text-current">
                <InfoIcon className="mt-1 size-5 shrink-0" />
                <p><Rich>{block.text}</Rich></p>
              </aside>
            )
          case "t": {
            // Headed 1, 2, …: the first column is part of the sentence, not a label.
            const positions = /^\d/.test(block.head[0])
            // The quiet column is the Persian one at the end, or else the label the row starts with.
            const last = block.head.length - 1
            const quiet = block.rows.every((row) => /[\u0600-\u06FF]/.test(row[last])) ? last : positions ? -1 : 0
            // Every table is about German, so its columns run left to right, also with Persian in it.
            return (
              <div key={i} dir="ltr" className="overflow-hidden rounded-xl border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {block.head.map((cell, c) => <TableHead key={c} className="whitespace-normal"><span dir="auto"><Auto>{cell}</Auto></span></TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {block.rows.map((row, r) => (
                      <TableRow key={r}>
                        {row.map((cell, c) => (
                          <TableCell key={c} className={cn("whitespace-normal", c === quiet ? "text-muted-foreground" : "font-medium")}>
                            <span dir="auto"><Auto>{cell}</Auto></span>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )
          }
          case "e":
            return (
              <div key={i} className="flex items-center gap-3 border-s-2 border-primary ps-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <De className="self-start text-lg leading-snug font-medium">{block.de}</De>
                  <p className="text-sm text-muted-foreground">{block.fa}</p>
                </div>
                <AudioButton clip={block.a} label="پخش جمله" />
              </div>
            )
        }
      })}
    </div>
  )
}
