import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getTodayIso } from '../utils/format.ts';

interface BookingCalendarProps {
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
}

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function BookingCalendar({ selectedDate, onSelectDate }: BookingCalendarProps) {
  const todayIso = getTodayIso();
  const initialParts = selectedDate.split('-').map(Number);
  const [viewYear, setViewYear] = useState(
    initialParts[0] || new Date().getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    Number.isInteger(initialParts[1]) ? initialParts[1] - 1 : new Date().getMonth()
  );

  const daysGrid = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; iso: string } | null> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: toIsoDate(viewYear, viewMonth, d),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="font-display text-base font-semibold text-[#1F140E]">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={handlePrevMonth}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#7B5E46]/25 bg-[#F6EEE5] text-[#3B291E] transition-colors hover:bg-white hover:text-[#1F140E]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={handleNextMonth}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#7B5E46]/25 bg-[#F6EEE5] text-[#3B291E] transition-colors hover:bg-white hover:text-[#1F140E]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-[#5C4434] mb-2">
        {DAY_HEADERS.map((label) => (
          <div key={label} className="py-1.5">
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {daysGrid.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-10" />;
          }
          const isPast = cell.iso < todayIso;
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayIso;

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={isPast}
              onClick={() => onSelectDate(cell.iso)}
              className={`h-10 rounded-lg font-mono text-sm tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                isSelected
                  ? 'bg-[#4E3424] font-semibold text-[#FDF8F3]'
                  : isPast
                  ? 'cursor-not-allowed text-[#9B826E]'
                  : isToday
                  ? 'border border-cyan-700/50 bg-cyan-500/15 font-semibold text-cyan-950 hover:bg-cyan-500/25'
                  : 'text-[#1F140E] hover:bg-[#DFCBB6]'
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
