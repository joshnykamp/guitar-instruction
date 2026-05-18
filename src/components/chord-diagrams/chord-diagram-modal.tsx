"use client"

import { useState, useEffect, useCallback } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { ChordDefinition } from "@/lib/chord-library"

interface ChordDiagramModalProps {
  chord: ChordDefinition
  allChords: ChordDefinition[]
  initialIndex: number
}

export function ChordDiagramModal({ chord, allChords, initialIndex }: ChordDiagramModalProps) {
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(initialIndex)

  const prev = useCallback(() => setIndex(i => (i - 1 + allChords.length) % allChords.length), [allChords.length])
  const next = useCallback(() => setIndex(i => (i + 1) % allChords.length), [allChords.length])

  // Reset to the clicked chord whenever the modal opens
  function handleOpen() {
    setIndex(initialIndex)
    setOpen(true)
  }

  // Arrow key navigation while modal is open
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") { e.preventDefault(); prev() }
      if (e.key === "ArrowRight") { e.preventDefault(); next() }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, prev, next])

  const current = allChords[index]
  const hasMultiple = allChords.length > 1

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label={`${chord.name} chord diagram — click to enlarge`}
        className="w-full hover:opacity-80 transition-opacity cursor-zoom-in"
      >
        <ChordDiagram chord={chord} size="md" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex flex-col items-center gap-2 max-w-sm w-full p-6">
          <DialogTitle className="sr-only">{current.name} chord diagram</DialogTitle>

          <div className="flex items-center gap-3 w-full justify-center">
            {hasMultiple && (
              <button
                type="button"
                onClick={prev}
                aria-label="Previous chord"
                className="rounded-full p-1.5 hover:bg-muted transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <div className="w-[220px]">
              <ChordDiagram chord={current} size="lg" />
            </div>

            {hasMultiple && (
              <button
                type="button"
                onClick={next}
                aria-label="Next chord"
                className="rounded-full p-1.5 hover:bg-muted transition-colors shrink-0"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {hasMultiple && (
            <div className="flex gap-1.5 mt-1">
              {allChords.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Go to ${allChords[i].name}`}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    i === index ? "bg-foreground" : "bg-muted-foreground/40"
                  }`}
                />
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
