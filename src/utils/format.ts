import type { BookingStatus, BookingWithDetails } from '../types.ts';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatIndonesianDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [y, m, d] = parts;
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dateObj);
}

export function getStatusTone(status: BookingStatus): {
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  switch (status) {
    case 'Lunas':
      return {
        text: 'text-emerald-900',
        bg: 'bg-emerald-500/15',
        border: 'border-emerald-700/35',
        label: 'Lunas',
      };
    case 'Dikonfirmasi':
      return {
        text: 'text-cyan-900',
        bg: 'bg-cyan-500/15',
        border: 'border-cyan-700/35',
        label: 'Dikonfirmasi',
      };
    case 'Dibatalkan':
      return {
        text: 'text-rose-900',
        bg: 'bg-rose-500/15',
        border: 'border-rose-700/35',
        label: 'Dibatalkan',
      };
    case 'Pending':
    default:
      return {
        text: 'text-amber-900',
        bg: 'bg-amber-500/15',
        border: 'border-amber-700/35',
        label: 'Menunggu Konfirmasi',
      };
  }
}

export function buildWhatsappConfirmationUrl(
  adminWhatsapp: string,
  booking: BookingWithDetails
): string {
  const cleanPhone = adminWhatsapp.replace(/\D/g, '') || '6281234567890';
  const lines = [
    `Halo Admin Resonance Studio, saya ingin konfirmasi booking studio:`,
    `Invoice: ${booking.invoiceCode}`,
    `Nama: ${booking.customerName}`,
    `Studio: ${booking.studioName}`,
    `Tanggal: ${formatIndonesianDate(booking.bookingDate)}`,
    `Jam: ${booking.timeSlots.join(', ')} (${booking.totalHours} jam)`,
    `Total Biaya: ${formatRupiah(booking.totalPrice)}`,
    `Status Saat Ini: ${booking.status}`,
  ];
  if (booking.notes) {
    lines.push(`Catatan: ${booking.notes}`);
  }
  const text = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${cleanPhone}?text=${text}`;
}
