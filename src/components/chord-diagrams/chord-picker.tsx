"use client";

import { CHORD_LIBRARY } from "@/lib/chord-library";
import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram";
import { Label } from "@/components/ui/label";

interface ChordPickerProps {
  selected: string[];
  onChange: (names: string[]) => void;
}

export function ChordPicker({ selected, onChange }: ChordPickerProps) {
  function toggle(name: string) {
    if (selected.includes(name)) {
      onChange(selected.filter((n) => n !== name));
    } else {
      onChange([...selected, name]);
    }
  }

  return (
    <div>
      <Label>Chords</Label>
      <div className="grid grid-cols-4 gap-3 mt-2">
        {CHORD_LIBRARY.map((chord) => {
          const isSelected = selected.includes(chord.name);
          return (
            <button
              key={chord.name}
              type="button"
              aria-label={
                isSelected
                  ? `${chord.name} chord diagram — selected. Click to remove.`
                  : `${chord.name} chord diagram — click to add.`
              }
              aria-pressed={isSelected}
              onClick={() => toggle(chord.name)}
              className={
                isSelected
                  ? "ring-2 ring-primary bg-card rounded-lg p-2 transition-colors"
                  : "border border-border rounded-lg p-2 hover:bg-muted transition-colors"
              }
            >
              <ChordDiagram chord={chord} size="sm" />
            </button>
          );
        })}
      </div>
      {selected.length === 0 && (
        <p className="text-xs text-muted-foreground mt-2">
          Select chords to include in this lesson.
        </p>
      )}
    </div>
  );
}
