import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { formatDateID } from "@/shared/lib/dates";

/** Padanan MonthNavigator untuk tampilan 7 hari. */
export function WeekNavigator({ start, end, canPrevious, onPrevious, onNext }: { start: string; end: string; canPrevious: boolean; onPrevious: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <Button variant="secondary" className="size-8 !px-0" onClick={onPrevious} disabled={!canPrevious} aria-label="Minggu sebelumnya"><ChevronLeft size={15} /></Button>
      <span className="min-w-44 text-center text-sm font-semibold text-slate-700" aria-live="polite">
        {formatDateID(start, { day: "numeric", month: "short" })} – {formatDateID(end)}
      </span>
      <Button variant="secondary" className="size-8 !px-0" onClick={onNext} aria-label="Minggu berikutnya"><ChevronRight size={15} /></Button>
    </div>
  );
}
