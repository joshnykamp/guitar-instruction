import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { CHROMATIC_NOTES, type NoteName } from "@/lib/fretboard";

interface NotePickerProps {
  style?: React.CSSProperties;
  onSelect: (note: NoteName) => void;
  onDismiss: () => void;
}

export function NotePicker({ style, onSelect, onDismiss }: NotePickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    pickerRef.current?.focus();
  }, []);

  return (
    <>
      {/* Backdrop for click-outside dismissal */}
      <div
        className="fixed inset-0 z-10"
        onClick={onDismiss}
        aria-hidden="true"
      />
      {/* Picker container */}
      <div
        ref={pickerRef}
        style={style}
        className="absolute z-20 rounded-lg border border-border bg-card p-2 shadow-lg"
        role="dialog"
        aria-label="Select note for this position"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onDismiss();
          }
        }}
      >
        <div className="grid grid-cols-3 gap-1">
          {CHROMATIC_NOTES.map((note) => (
            <Button
              key={note}
              variant="outline"
              size="sm"
              onClick={() => onSelect(note)}
            >
              {note}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
