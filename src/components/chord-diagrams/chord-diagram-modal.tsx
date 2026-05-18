"use client"

import { useState } from "react"
import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { ChordDefinition } from "@/lib/chord-library"

interface ChordDiagramModalProps {
  chord: ChordDefinition
}

export function ChordDiagramModal({ chord }: ChordDiagramModalProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${chord.name} chord diagram — click to enlarge`}
        className="hover:opacity-80 transition-opacity cursor-zoom-in"
      >
        <ChordDiagram chord={chord} size="md" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex flex-col items-center gap-4 max-w-xs">
          <DialogTitle className="sr-only">{chord.name} chord diagram</DialogTitle>
          <ChordDiagram chord={chord} size="lg" />
        </DialogContent>
      </Dialog>
    </>
  )
}
