"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/dashboard/empty-state";
import { ChordDiagram } from "@/components/chord-diagrams/chord-diagram";
import { saveChordTimerScore } from "@/app/dashboard/practice/actions";
import {
  CHORD_GROUPS,
  buildChordPairString,
  formatChordPair,
  groupByChordPair,
} from "@/lib/chords";
import { getChord } from "@/lib/chord-library";

interface ChordTimerClientProps {
  initialScores: {
    id: string;
    chordPair: string;
    count: number;
    recordedAt: Date;
  }[];
}

type Phase = "picker" | "running" | "entry" | "saved";
type Mode = "pair" | "sequence";

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function ChordSelectDropdown({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  ariaLabel?: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-[180px]" aria-label={ariaLabel}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {CHORD_GROUPS.map((group) => (
          <SelectGroup key={group.group}>
            <SelectLabel>{group.group}</SelectLabel>
            {group.chords.map((chord) => (
              <SelectItem key={chord.value} value={chord.value}>
                {chord.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ChordTimerClient({ initialScores }: ChordTimerClientProps) {
  const router = useRouter();

  // State machine
  const [phase, setPhase] = useState<Phase>("picker");
  const [mode, setMode] = useState<Mode>("pair");

  // Chord selection: up to 4 slots
  const [slot0, setSlot0] = useState("");
  const [slot1, setSlot1] = useState("");
  const [slot2, setSlot2] = useState("");
  const [slot3, setSlot3] = useState("");
  const [showFourthSlot, setShowFourthSlot] = useState(false);

  // Timer
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Entry + save
  const [countInput, setCountInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Score history accordion
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  // Derive chord pair string from current slot state
  const activeSlots =
    mode === "pair"
      ? [slot0, slot1]
      : showFourthSlot
        ? [slot0, slot1, slot2, slot3]
        : [slot0, slot1, slot2];

  const chordPairString = buildChordPairString(activeSlots);

  const isStartEnabled =
    mode === "pair"
      ? slot0 !== "" && slot1 !== ""
      : showFourthSlot
        ? slot0 !== "" && slot1 !== "" && slot2 !== "" && slot3 !== ""
        : slot0 !== "" && slot1 !== "" && slot2 !== "";

  // Timer countdown effect
  useEffect(() => {
    if (phase !== "running") return;

    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setPhase("entry");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [phase]);

  function handleStart() {
    setSecondsLeft(60);
    setSaveError(null);
    setCountInput("");
    setPhase("running");
  }

  function handleCancel() {
    setPhase("picker");
    setSecondsLeft(60);
    setSaveError(null);
    setCountInput("");
  }

  function handleRestart() {
    setSecondsLeft(60);
  }

  async function handleSave() {
    setSaveError(null);
    setIsSaving(true);
    try {
      const result = await saveChordTimerScore(
        chordPairString,
        Number(countInput)
      );
      if ("error" in result) {
        setSaveError(result.error);
        return;
      }
      setPhase("saved");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  function handleRunAnother() {
    setPhase("picker");
    setSecondsLeft(60);
    setCountInput("");
    setSlot0("");
    setSlot1("");
    setSlot2("");
    setSlot3("");
    setShowFourthSlot(false);
    setSaveError(null);
  }

  // Score history groups
  const scoreGroups = groupByChordPair(initialScores);

  return (
    <div className="space-y-8">
      {/* Timer section */}
      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="mb-6 text-base font-semibold text-foreground">
          Chord Timer
        </h2>

        {/* PICKER STATE */}
        {phase === "picker" && (
          <div className="space-y-6">
            <Tabs
              value={mode}
              onValueChange={(val) => {
                setMode(val as Mode);
                setSlot0("");
                setSlot1("");
                setSlot2("");
                setSlot3("");
                setShowFourthSlot(false);
              }}
            >
              <TabsList>
                <TabsTrigger value="pair">Pair</TabsTrigger>
                <TabsTrigger value="sequence">Sequence</TabsTrigger>
              </TabsList>

              <TabsContent value="pair" className="mt-4">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                  <ChordSelectDropdown
                    value={slot0}
                    onChange={setSlot0}
                    placeholder="First chord"
                    ariaLabel="First chord"
                  />
                  <span className="text-sm text-muted-foreground">→</span>
                  <ChordSelectDropdown
                    value={slot1}
                    onChange={setSlot1}
                    placeholder="Second chord"
                    ariaLabel="Second chord"
                  />
                </div>
              </TabsContent>

              <TabsContent value="sequence" className="mt-4">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <ChordSelectDropdown
                    value={slot0}
                    onChange={setSlot0}
                    placeholder="First chord"
                    ariaLabel="First chord"
                  />
                  <span className="text-sm text-muted-foreground">→</span>
                  <ChordSelectDropdown
                    value={slot1}
                    onChange={setSlot1}
                    placeholder="Second chord"
                    ariaLabel="Second chord"
                  />
                  <span className="text-sm text-muted-foreground">→</span>
                  <ChordSelectDropdown
                    value={slot2}
                    onChange={setSlot2}
                    placeholder="Third chord"
                    ariaLabel="Third chord"
                  />
                  {showFourthSlot ? (
                    <>
                      <span className="text-sm text-muted-foreground">→</span>
                      <ChordSelectDropdown
                        value={slot3}
                        onChange={setSlot3}
                        placeholder="Fourth chord"
                        ariaLabel="Optional 4th chord"
                      />
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFourthSlot(true)}
                    >
                      + Add chord
                    </Button>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            <Button onClick={handleStart} disabled={!isStartEnabled}>
              Start session
            </Button>
          </div>
        )}

        {/* RUNNING STATE */}
        {phase === "running" && (
          <div className="flex flex-col items-center space-y-8 py-8">
            <p
              className="text-[10rem] font-bold text-foreground tabular-nums leading-none"
              role="timer"
              aria-live="polite"
              aria-label={`${secondsLeft} seconds remaining`}
            >
              {secondsLeft}
            </p>
            <div className="flex justify-center gap-6 flex-wrap">
              {activeSlots.filter(Boolean).map((name) => {
                const chord = getChord(name);
                if (!chord) return null;
                return (
                  <div key={name} className="w-28">
                    <ChordDiagram chord={chord} size="md" />
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3">
              <Button variant="destructive" onClick={handleCancel}>
                Cancel
              </Button>
              <Button variant="outline" onClick={handleRestart}>
                Restart
              </Button>
            </div>
          </div>
        )}

        {/* ENTRY STATE */}
        {phase === "entry" && (
          <div className="space-y-6">
            <div className="flex justify-center gap-6 flex-wrap pt-2">
              {activeSlots.filter(Boolean).map((name) => {
                const chord = getChord(name);
                if (!chord) return null;
                return (
                  <div key={name} className="w-24">
                    <ChordDiagram chord={chord} size="md" />
                  </div>
                );
              })}
            </div>
            <p className="text-sm text-muted-foreground">
              60 seconds · {formatChordPair(chordPairString)}
            </p>
            <div className="space-y-2">
              <label
                htmlFor="count-input"
                className="text-sm font-medium text-foreground"
              >
                How many changes did you make?
              </label>
              <div className="flex items-center gap-3">
                <Input
                  id="count-input"
                  type="number"
                  min="0"
                  max="999"
                  placeholder="0"
                  value={countInput}
                  onChange={(e) => setCountInput(e.target.value)}
                  className="w-24"
                />
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    "Save score"
                  )}
                </Button>
              </div>
            </div>
            {saveError && (
              <p className="text-sm text-destructive" role="alert">
                {saveError}
              </p>
            )}
            <Button variant="outline" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        )}

        {/* SAVED STATE */}
        {phase === "saved" && (
          <div className="space-y-4">
            <div className="rounded bg-emerald-400/10 p-3 text-sm text-emerald-400">
              Saved! {countInput} changes for {formatChordPair(chordPairString)}
            </div>
            <Button onClick={handleRunAnother}>Run another session</Button>
          </div>
        )}
      </div>

      <Separator />

      {/* SCORE HISTORY SECTION */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Score History</h2>

        {scoreGroups.length === 0 ? (
          <EmptyState
            icon={Timer}
            heading="No scores yet"
            body="Complete a session to see your score history here."
          />
        ) : (
          <div className="space-y-2">
            {scoreGroups.map((group) => {
              const isOpen = openGroup === group.chordPair;
              const panelId = `history-panel-${group.chordPair.replace(/[^a-zA-Z0-9]/g, "-")}`;
              const headerId = `history-header-${group.chordPair.replace(/[^a-zA-Z0-9]/g, "-")}`;

              return (
                <div
                  key={group.chordPair}
                  className="rounded-lg border border-border overflow-hidden"
                >
                  <button
                    id={headerId}
                    type="button"
                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                    onClick={() =>
                      setOpenGroup(isOpen ? null : group.chordPair)
                    }
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                  >
                    <span className="text-sm font-medium text-foreground">
                      {formatChordPair(group.chordPair)}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground">
                        Best: {group.best} · Last: {group.last}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {isOpen && (
                    <section id={panelId} aria-labelledby={headerId}>
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-t border-border bg-muted/50">
                            <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Date
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Count
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.rows.map((row, idx) => (
                            <tr
                              key={row.id}
                              className={`border-t border-border ${
                                idx % 2 === 0 ? "bg-muted/30" : ""
                              }`}
                            >
                              <td className="px-4 py-3 text-sm text-foreground">
                                {formatDate(row.recordedAt)}
                              </td>
                              <td className="px-4 py-3 text-sm text-foreground">
                                {row.count}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </section>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
