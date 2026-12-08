import { useMemo, useState } from 'react';
import { FileText, MessageCircle, Search } from 'lucide-react';
import {
  buildWhatsappConfirmationUrl,
  formatRupiah,
  formatShortDate,
  getStatusTone,
} from '../utils/format.ts';
import type { BookingStatus, BookingWithDetails } from '../types.ts';

interface CustomerHistoryViewProps {
  bookings: BookingWithDetails[];
  loading: boolean;
  adminWhatsapp: string;
  onViewInvoice: (booking: BookingWithDetails) => void;
  onCancelBooking: (bookingId: number) => Promise<void>;
  onGoBooking: () => void;
}

const FILTER_OPTIONS: Array<'Semua' | BookingStatus> = [
  'Semua',
  'Pending',
  'Dikonfirmasi',
  'Lunas',
  'Dibatalkan',
];

export function CustomerHistoryView({
  bookings,
  loading,
  adminWhatsapp,
  onViewInvoice,
  onCancelBooking,
  onGoBooking,
}: CustomerHistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'Semua' | BookingStatus>('Semua');
  const [query, setQuery] = useState('');
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'Semua' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.invoiceCode.toLowerCase().includes(q) ||
        b.studioName.toLowerCase().includes(q) ||
        b.bookingDate.includes(q)
      );
    });
  }, [bookings, statusFilter, query]);

  const handleCancel = async (id: number) => {
    setCancellingId(id);
    try {
      await onCancelBooking(id);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F140E] sm:text-3xl">
            Riwayat Booking Saya
          </h1>
          <p className="mt-1 text-sm text-[#4A3527]">
            Pantau status konfirmasi jadwal, buka invoice pembayaran, atau konfirmasi melalui WhatsApp.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoBooking}
          className="self-start rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
        >
          Buat Booking Baru
        </button>
      </div>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EDE0D2] p-1 border border-[#7B5E46]/25">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setStatusFilter(opt)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === opt
                  ? 'bg-[#4E3424] hover:bg-[#3B2619] text-white'
                  : 'text-[#4A3527] hover:text-[#1F140E]'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5544]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode invoice atau studio..."
            className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] py-2 pl-10 pr-4 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-violet-600 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl border border-[#7B5E46]/20 bg-[#EDE0D2]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-10 text-center">
          <p className="text-sm font-medium text-[#3B291E]">
            {bookings.length === 0
              ? 'Anda belum memiliki riwayat booking studio.'
              : 'Tidak ada booking yang cocok dengan filter pencarian.'}
          </p>
          <button
            type="button"
            onClick={onGoBooking}
            className="mt-4 rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Jadwalkan Sesi Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => {
            const tone = getStatusTone(booking.status);
            const waUrl = buildWhatsappConfirmationUrl(adminWhatsapp, booking);

            return (
              <div
                key={booking.id}
                className="flex flex-col gap-4 rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span className="font-mono font-semibold text-violet-900 tabular-nums">
                      {booking.invoiceCode}
                    </span>
                    <span aria-hidden="true" className="text-[#8A6D57]">
                      ·
                    </span>
                    <span className={`font-semibold ${tone.text}`}>{tone.label}</span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#1F140E]">
                    {booking.studioName}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A3527]">
                    <span>{formatShortDate(booking.bookingDate)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#1F140E] tabular-nums">
                      {booking.timeSlots.join(', ')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{booking.totalHours} jam</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#7B5E46]/20 pt-4 lg:border-t-0 lg:pt-0">
                  <div className="lg:text-right">
                    <div className="text-xs text-[#5C4434]">Total Tagihan</div>
                    <div className="font-mono text-lg font-bold text-[#1F140E] tabular-nums">
                      {formatRupiah(booking.totalPrice)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewInvoice(booking)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2 text-xs font-semibold text-[#1F140E] hover:bg-white whitespace-nowrap shrink-0"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Invoice
                    </button>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4E3424] hover:bg-[#3B2619] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Konfirmasi WA
                    </a>

                    {booking.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                        className="rounded-lg border border-rose-700/35 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {cancellingId === booking.id ? 'Membatalkan...' : 'Batalkan'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
