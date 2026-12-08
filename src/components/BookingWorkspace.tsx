import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, Lock, Check } from 'lucide-react';
import { BookingCalendar } from './BookingCalendar.tsx';
import { createLocalBooking, getStudioBookedSlots } from '../services/localStore.ts';
import { formatIndonesianDate, formatRupiah } from '../utils/format.ts';
import {
  OPERATIONAL_SLOTS,
  type BookingWithDetails,
  type PublicUser,
  type Studio,
} from '../types.ts';

interface BookingWorkspaceProps {
  studios: Studio[];
  selectedStudioId: number;
  onSelectStudio: (studioId: number) => void;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  selectedSlots: string[];
  onToggleSlot: (slot: string) => void;
  onClearSlots: () => void;
  user: PublicUser | null;
  onRequireLogin: () => void;
  onBookingCreated: (booking: BookingWithDetails) => void;
}

export function BookingWorkspace({
  studios,
  selectedStudioId,
  onSelectStudio,
  selectedDate,
  onSelectDate,
  selectedSlots,
  onToggleSlot,
  onClearSlots,
  user,
  onRequireLogin,
  onBookingCreated,
}: BookingWorkspaceProps) {
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedStudio = useMemo(
    () => studios.find((s) => s.id === selectedStudioId) ?? studios[0] ?? null,
    [studios, selectedStudioId]
  );

  const refreshSlots = (studioId: number, date: string) => {
    setBookedSlots(getStudioBookedSlots(studioId, date));
  };

  useEffect(() => {
    if (!selectedStudio) return;
    setErrorMsg(null);
    refreshSlots(selectedStudio.id, selectedDate);
  }, [selectedStudio?.id, selectedDate]);

  const totalHours = selectedSlots.length;
  const totalPrice = (selectedStudio?.pricePerHour ?? 0) * totalHours;

  const handleConfirmBooking = () => {
    if (!selectedStudio) return;
    if (!user) {
      onRequireLogin();
      return;
    }
    if (selectedSlots.length === 0) {
      setErrorMsg('Pilih minimal 1 slot jam latihan terlebih dahulu.');
      return;
    }

    setErrorMsg(null);
    const result = createLocalBooking({
      userId: user.id,
      studioId: selectedStudio.id,
      bookingDate: selectedDate,
      timeSlots: selectedSlots,
      notes,
    });

    if (!result.ok) {
      setErrorMsg(result.error);
      refreshSlots(selectedStudio.id, selectedDate);
      return;
    }

    setNotes('');
    onClearSlots();
    refreshSlots(selectedStudio.id, selectedDate);
    onBookingCreated(result.booking);
  };

  if (!selectedStudio) {
    return (
      <section id="booking" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-8 text-center text-sm text-[#4A3527]">
          Belum ada studio aktif yang tersedia untuk dipesan saat ini.
        </div>
      </section>
    );
  }

  return (
    <section id="booking" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1F140E] sm:text-3xl">
            Jadwal &amp; Reservasi Studio
          </h2>
          <p className="mt-1.5 text-sm text-[#4A3527]">
            Pilih ruangan, tentukan tanggal pada kalender, lalu klik slot jam yang masih tersedia.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-[#4A3527]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F6EEE5] border border-[#7B5E46]/40" />
            Tersedia
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4E3424]" />
            Dipilih
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#C5AC95] border border-[#7B5E46]/30" />
            Terkunci
          </span>
        </div>
      </div>

      {/* Step 1: Studio Switcher */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {studios.map((studio) => {
          const active = studio.id === selectedStudio.id;
          return (
            <button
              key={studio.id}
              type="button"
              onClick={() => {
                onSelectStudio(studio.id);
                onClearSlots();
              }}
              className={`rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-[#4E3424] bg-[#F6EEE5] ring-1 ring-[#4E3424]/30'
                  : 'border-[#7B5E46]/25 bg-[#EDE0D2] hover:bg-[#F3E8DC]'
              }`}
            >
              <div className="text-xs text-[#5C4434] truncate">{studio.category}</div>
              <div className="mt-1 font-display text-sm font-semibold text-[#1F140E] truncate">
                {studio.name}
              </div>
              <div className="mt-2 font-mono text-xs font-semibold text-[#4E3424] tabular-nums">
                {formatRupiah(studio.pricePerHour)} / jam
              </div>
            </button>
          );
        })}
      </div>

      {/* Step 2 & 3: Calendar + Slots + Checkout Summary */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <BookingCalendar
            selectedDate={selectedDate}
            onSelectDate={(newDate) => {
              onSelectDate(newDate);
              onClearSlots();
            }}
          />

          <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#4E3424]" />
                <h3 className="font-display text-base font-semibold text-[#1F140E]">
                  Slot Jam Tersedia
                </h3>
              </div>
              <span className="text-xs font-medium text-[#5C4434]">
                {formatIndonesianDate(selectedDate)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {OPERATIONAL_SLOTS.map((slot) => {
                const isOccupied = bookedSlots.includes(slot);
                const isSelected = selectedSlots.includes(slot);

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isOccupied}
                    onClick={() => onToggleSlot(slot)}
                    className={`flex h-12 items-center justify-between rounded-lg border px-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3424] ${
                      isOccupied
                        ? 'cursor-not-allowed border-[#7B5E46]/20 bg-[#C7AE97] text-[#6E5544]'
                        : isSelected
                        ? 'border-transparent bg-[#4E3424] hover:bg-[#3B2619] text-[#FDF8F3]'
                        : 'border-[#7B5E46]/25 bg-[#F6EEE5] text-[#1F140E] hover:border-[#4E3424]/50 hover:bg-white'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isOccupied ? 'line-through' : 'font-semibold'
                      }`}
                    >
                      {slot}
                    </span>
                    {isOccupied ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#5C4434]">
                        <Lock className="h-3 w-3" />
                        Terisi
                      </span>
                    ) : isSelected ? (
                      <Check className="h-4 w-4 text-white shrink-0" />
                    ) : (
                      <span className="text-[11px] text-[#5C4434]">Kosong</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-5 rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4E3424]">
            <CalendarDays className="h-4 w-4" />
            <span>Ringkasan Reservasi</span>
          </div>

          <h3 className="mt-2 font-display text-xl font-bold text-[#1F140E]">
            {selectedStudio.name}
          </h3>
          <p className="mt-1 text-xs text-[#5C4434]">
            {selectedStudio.category} · {selectedStudio.capacity}
          </p>

          <div className="my-5 divide-y divide-[#7B5E46]/20 border-y border-[#7B5E46]/20 text-sm">
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5C4434]">Tanggal Sesi</span>
              <span className="font-semibold text-[#1F140E]">
                {formatIndonesianDate(selectedDate)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4 py-3">
              <span className="text-[#5C4434] shrink-0">Slot Jam Dipilih</span>
              <div className="text-right">
                {selectedSlots.length > 0 ? (
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {selectedSlots.map((slot) => (
                      <span
                        key={slot}
                        className="font-mono text-xs font-semibold text-[#4E3424] tabular-nums"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs text-[#6E5544]">Belum ada slot dipilih</span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5C4434]">Tarif per Jam</span>
              <span className="font-mono font-medium text-[#1F140E] tabular-nums">
                {formatRupiah(selectedStudio.pricePerHour)}
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#5C4434]">Durasi Total</span>
              <span className="font-mono font-medium text-[#1F140E] tabular-nums">
                {totalHours} jam
              </span>
            </div>
          </div>

          <div className="mb-5">
            <label
              htmlFor="booking-notes"
              className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
            >
              Catatan Tambahan (Opsional)
            </label>
            <textarea
              id="booking-notes"
              rows={2}
              maxLength={250}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Bawa gitar sendiri, butuh 2 stand mic tambahan"
              className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
            />
          </div>

          <div className="mb-5 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-[#3B291E]">Total Pembayaran</span>
            <span className="font-mono text-2xl font-bold text-[#1F140E] tabular-nums">
              {formatRupiah(totalPrice)}
            </span>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-700/35 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-900"
            >
              {errorMsg}
            </div>
          )}

          {user ? (
            <button
              type="button"
              disabled={selectedSlots.length === 0}
              onClick={handleConfirmBooking}
              className="w-full rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-5 py-3.5 text-sm font-semibold text-[#FDF8F3] transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            >
              Konfirmasi &amp; Buat Invoice
            </button>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onRequireLogin}
                className="w-full rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-5 py-3.5 text-sm font-semibold text-[#FDF8F3] transition-colors"
              >
                Masuk / Daftar untuk Booking
              </button>
              <p className="text-center text-xs text-[#5C4434]">
                Pilihan studio, tanggal, dan jam Anda akan tetap tersimpan setelah login.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
