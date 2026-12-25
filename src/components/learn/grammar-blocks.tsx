"use client"

import { InfoIcon } from "@/components/icons"
import { AudioButton } from "@/components/learn/audio-button"
import { Auto, De, Rich } from "@/components/learn/text"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { GrammarBlock } from "@/lib/learn/types"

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
            const german = block.head.every((cell) => !/[\u0600-\u06FF]/.test(cell))
            return (
              <div key={i} dir={german ? "ltr" : "rtl"} className="overflow-hidden rounded-xl border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {block.head.map((cell, c) => <TableHead key={c}><Auto>{cell}</Auto></TableHead>)}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {block.rows.map((row, r) => (
                      <TableRow key={r}>
                        {row.map((cell, c) => (
                          <TableCell key={c} className={c === 0 ? "text-muted-foreground" : "font-medium"}>
                            <Auto>{cell}</Auto>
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
