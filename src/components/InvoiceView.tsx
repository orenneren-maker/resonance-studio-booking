import { useState } from 'react';
import { ArrowLeft, Check, Download, MessageCircle, Printer } from 'lucide-react';
import {
  buildWhatsappConfirmationUrl,
  formatIndonesianDate,
  formatRupiah,
  getStatusTone,
} from '../utils/format.ts';
import type { BookingWithDetails } from '../types.ts';

interface InvoiceViewProps {
  booking: BookingWithDetails;
  adminWhatsapp: string;
  onBack: () => void;
  backLabel?: string;
}

function downloadInvoicePng(booking: BookingWithDetails): boolean {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Warm coksu paper background
  ctx.fillStyle = '#EDE0D2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer card frame
  ctx.fillStyle = '#F6EEE5';
  ctx.fillRect(40, 40, canvas.width - 80, canvas.height - 80);
  ctx.strokeStyle = '#7B5E46';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

  // Header bar in coklat tua
  ctx.fillStyle = '#4E3424';
  ctx.fillRect(40, 40, canvas.width - 80, 140);

  ctx.fillStyle = '#E6D4C2';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('RESONANCE MUSIC STUDIO · INVOICE RESERVASI', 80, 92);

  ctx.fillStyle = '#FDF8F3';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(booking.invoiceCode, 80, 142);

  // Status badge on header right
  ctx.font = 'bold 20px sans-serif';
  const statusText = `Status: ${booking.status}`;
  const statusWidth = ctx.measureText(statusText).width + 36;
  ctx.fillStyle = '#F6EEE5';
  ctx.fillRect(canvas.width - 80 - statusWidth, 95, statusWidth, 44);
  ctx.fillStyle = '#4E3424';
  ctx.fillText(statusText, canvas.width - 62 - statusWidth, 124);

  let y = 235;
  const leftX = 80;
  const rightX = 510;

  // Customer info
  ctx.fillStyle = '#5C4434';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('DATA PEMESAN', leftX, y);
  ctx.fillText('DETAIL STUDIO & JADWAL', rightX, y);

  y += 32;
  ctx.fillStyle = '#1F140E';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(booking.customerName, leftX, y);
  ctx.fillText(booking.studioName, rightX, y);

  y += 30;
  ctx.fillStyle = '#3B291E';
  ctx.font = '18px sans-serif';
  ctx.fillText(booking.customerEmail, leftX, y);
  ctx.fillText(formatIndonesianDate(booking.bookingDate), rightX, y);

  y += 28;
  ctx.fillText(`WA: ${booking.customerWhatsapp}`, leftX, y);
  ctx.fillStyle = '#4E3424';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(
    `${booking.timeSlots.join(', ')} (${booking.totalHours} jam)`,
    rightX,
    y
  );

  // Divider
  y += 45;
  ctx.strokeStyle = '#C9B19A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(canvas.width - 80, y);
  ctx.stroke();

  // Breakdown
  y += 45;
  ctx.fillStyle = '#5C4434';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('RINCIAN BIAYA', leftX, y);

  y += 38;
  ctx.fillStyle = '#1F140E';
  ctx.font = '19px sans-serif';
  ctx.fillText(
    `Sewa ${booking.studioName} (${booking.totalHours} jam x ${formatRupiah(booking.studioPricePerHour)})`,
    leftX,
    y
  );

  y += 36;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`Subtotal: ${formatRupiah(booking.totalPrice)}`, leftX, y);

  if (booking.notes) {
    y += 38;
    ctx.fillStyle = '#5C4434';
    ctx.font = '17px sans-serif';
    ctx.fillText(`Catatan: ${booking.notes.slice(0, 75)}`, leftX, y);
  }

  // Total box
  y += 48;
  ctx.fillStyle = '#EDE0D2';
  ctx.fillRect(80, y, canvas.width - 160, 88);
  ctx.fillStyle = '#4E3424';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TOTAL TAGIHAN', 110, y + 52);
  ctx.font = 'bold 34px monospace';
  const totalStr = formatRupiah(booking.totalPrice);
  const totalW = ctx.measureText(totalStr).width;
  ctx.fillText(totalStr, canvas.width - 110 - totalW, y + 54);

  // Payment instructions
  y += 140;
  ctx.fillStyle = '#5C4434';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('REKENING PEMBAYARAN (a.n. Resonance Music Studio)', leftX, y);

  y += 34;
  ctx.fillStyle = '#1F140E';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('BCA: 8830-4412-901     |     Mandiri: 1310-0092-8812-4', leftX, y);

  y += 55;
  ctx.fillStyle = '#5C4434';
  ctx.font = '15px sans-serif';
  ctx.fillText(
    'Simpan struk ini dan kirim konfirmasi melalui WhatsApp Resonance Studio.',
    leftX,
    y
  );

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${booking.invoiceCode}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');

  return true;
}

export function InvoiceView({
  booking,
  adminWhatsapp,
  onBack,
  backLabel = 'Kembali',
}: InvoiceViewProps) {
  const tone = getStatusTone(booking.status);
  const waUrl = buildWhatsappConfirmationUrl(adminWhatsapp, booking);
  const [notice, setNotice] = useState<string | null>(null);

  const handlePrint = () => {
    const inIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    if (!inIframe) {
      window.print();
      return;
    }

    // Embedded preview iframes block window.print(); provide instant downloadable receipt fallback
    downloadInvoicePng(booking);
    setNotice(
      'Mode preview membatasi dialog cetak browser secara langsung, sehingga struk invoice (.png) otomatis diunduh agar siap dicetak atau dibagikan.'
    );
  };

  const handleDownload = () => {
    downloadInvoicePng(booking);
    setNotice(`Struk invoice ${booking.invoiceCode}.png berhasil diunduh.`);
  };

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#3B291E] hover:text-[#1F140E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-[#7B5E46]/30 bg-[#EDE0D2] px-4 py-2 text-xs font-semibold text-[#1F140E] transition-colors hover:bg-[#F6EEE5]"
          >
            <Download className="h-4 w-4" />
            Unduh Struk (PNG)
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4E3424] px-4 py-2 text-xs font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619]"
          >
            <Printer className="h-4 w-4" />
            Cetak Invoice
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="no-print mb-5 flex items-center gap-2.5 rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-3 text-xs font-medium text-[#1F140E]"
        >
          <Check className="h-4 w-4 shrink-0 text-emerald-800" />
          <span>{notice}</span>
        </div>
      )}

      <div className="rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-[#7B5E46]/20 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#5C4434]">Invoice Reservasi Studio</p>
            <h1 className="mt-1 font-mono text-xl font-bold text-[#1F140E] tabular-nums sm:text-2xl">
              {booking.invoiceCode}
            </h1>
            <p className="mt-1 text-xs text-[#5C4434]">
              Dibuat pada{' '}
              {new Intl.DateTimeFormat('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(booking.createdAt))}
            </p>
          </div>

          <div
            className={`inline-flex items-center self-start rounded-lg border px-3.5 py-1.5 text-xs font-semibold ${tone.bg} ${tone.border} ${tone.text}`}
          >
            Status: {tone.label}
          </div>
        </div>

        <div className="grid gap-6 border-b border-[#7B5E46]/20 py-6 sm:grid-cols-2 text-sm">
          <div>
            <h2 className="text-xs font-semibold text-[#5C4434]">Data Pemesan</h2>
            <p className="mt-1.5 font-semibold text-[#1F140E]">{booking.customerName}</p>
            <p className="mt-0.5 text-[#3B291E]">{booking.customerEmail}</p>
            <p className="mt-0.5 font-mono text-xs text-[#3B291E] tabular-nums">
              WA: {booking.customerWhatsapp}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[#5C4434]">Detail Studio &amp; Jadwal</h2>
            <p className="mt-1.5 font-semibold text-[#1F140E]">{booking.studioName}</p>
            <p className="mt-0.5 text-[#3B291E]">
              {formatIndonesianDate(booking.bookingDate)}
            </p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-violet-900 tabular-nums">
              {booking.timeSlots.join(' · ')} ({booking.totalHours} jam)
            </p>
          </div>
        </div>

        <div className="py-6 border-b border-[#7B5E46]/20">
          <h2 className="mb-3 text-xs font-semibold text-[#5C4434]">Rincian Biaya</h2>
          <div className="flex items-center justify-between text-sm text-[#3B291E]">
            <span>
              Sewa {booking.studioName} ({booking.totalHours} jam &times;{' '}
              <span className="font-mono tabular-nums">
                {formatRupiah(booking.studioPricePerHour)}
              </span>
              )
            </span>
            <span className="font-mono font-semibold text-[#1F140E] tabular-nums">
              {formatRupiah(booking.totalPrice)}
            </span>
          </div>
          {booking.notes && (
            <p className="mt-3 text-xs text-[#5C4434]">
              Catatan sesi: <span className="font-medium text-[#1F140E]">{booking.notes}</span>
            </p>
          )}
          <div className="mt-5 flex items-baseline justify-between border-t border-[#7B5E46]/20 pt-4">
            <span className="text-sm font-semibold text-[#3B291E]">Total Tagihan</span>
            <span className="font-mono text-2xl font-bold text-violet-900 tabular-nums">
              {formatRupiah(booking.totalPrice)}
            </span>
          </div>
        </div>

        <div className="pt-6">
          <h2 className="text-xs font-semibold text-[#5C4434]">
            Instruksi Pembayaran &amp; Konfirmasi
          </h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 text-xs text-[#3B291E]">
            <div className="rounded-xl bg-[#F6EEE5] p-4 border border-[#7B5E46]/20">
              <p className="font-semibold text-[#1F140E]">Transfer Bank BCA</p>
              <p className="mt-1 font-mono text-sm font-semibold text-violet-900 tabular-nums">
                8830-4412-901
              </p>
              <p className="mt-0.5 text-[#5C4434]">a.n. Resonance Music Studio</p>
            </div>
            <div className="rounded-xl bg-[#F6EEE5] p-4 border border-[#7B5E46]/20">
              <p className="font-semibold text-[#1F140E]">Transfer Bank Mandiri</p>
              <p className="mt-1 font-mono text-sm font-semibold text-violet-900 tabular-nums">
                1310-0092-8812-4
              </p>
              <p className="mt-0.5 text-[#5C4434]">a.n. Resonance Music Studio</p>
            </div>
          </div>

          <div className="no-print mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#5C4434]">
              Kirim bukti transfer atau konfirmasi kedatangan langsung ke admin via WhatsApp.
            </p>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619] whitespace-nowrap shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              Konfirmasi via WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
