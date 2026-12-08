import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Edit3, FileText, Plus, Search, Trash2, X } from 'lucide-react';
import { StudioImage } from './StudioImage.tsx';
import { formatRupiah, formatShortDate, getStatusTone } from '../utils/format.ts';
import {
  STUDIO_IMAGE_PRESETS,
  type BookingStatus,
  type BookingWithDetails,
  type Studio,
} from '../types.ts';

interface AdminDashboardViewProps {
  authToken: string;
  onViewInvoice: (booking: BookingWithDetails) => void;
  onStudiosChanged: () => void;
}

const BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Dikonfirmasi',
  'Lunas',
  'Dibatalkan',
];

interface StudioFormState {
  name: string;
  category: string;
  pricePerHour: string;
  capacity: string;
  description: string;
  facilitiesText: string;
  imageUrl: string;
  isActive: boolean;
}

const EMPTY_STUDIO_FORM: StudioFormState = {
  name: '',
  category: '',
  pricePerHour: '150000',
  capacity: 'Maks. 6 Musisi',
  description: '',
  facilitiesText: 'Drum Set Akustik, Guitar & Bass Amp, Mic Vokal, AC',
  imageUrl: STUDIO_IMAGE_PRESETS[0].url,
  isActive: true,
};

export function AdminDashboardView({
  authToken,
  onViewInvoice,
  onStudiosChanged,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'bookings' | 'studios'>('bookings');
  const [bookings, setBookings] = useState<BookingWithDetails[]>([]);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [bookingFilter, setBookingFilter] = useState<'Semua' | BookingStatus>('Semua');
  const [bookingSearch, setBookingSearch] = useState('');
  const [updatingBookingId, setUpdatingBookingId] = useState<number | null>(null);

  const [studioFormOpen, setStudioFormOpen] = useState(false);
  const [editingStudioId, setEditingStudioId] = useState<number | null>(null);
  const [studioForm, setStudioForm] = useState<StudioFormState>(EMPTY_STUDIO_FORM);
  const [savingStudio, setSavingStudio] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [bookingsRes, studiosRes] = await Promise.all([
        fetch('/api/admin/bookings', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch('/api/admin/studios', {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);

      if (bookingsRes.ok) {
        const bData = await bookingsRes.json();
        setBookings(bData.bookings || []);
      }
      if (studiosRes.ok) {
        const sData = await studiosRes.json();
        setStudios(sData.studios || []);
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memuat data dashboard admin.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [authToken]);

  const metrics = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === 'Pending').length;
    const confirmedOrPaid = bookings.filter(
      (b) => b.status === 'Dikonfirmasi' || b.status === 'Lunas'
    ).length;
    const revenue = bookings
      .filter((b) => b.status === 'Dikonfirmasi' || b.status === 'Lunas')
      .reduce((acc, b) => acc + b.totalPrice, 0);

    return { total, pending, confirmedOrPaid, revenue };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingFilter !== 'Semua' && b.status !== bookingFilter) return false;
      if (!q) return true;
      return (
        b.invoiceCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerEmail.toLowerCase().includes(q) ||
        b.studioName.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingFilter, bookingSearch]);

  const handleStatusChange = async (bookingId: number, newStatus: BookingStatus) => {
    setUpdatingBookingId(bookingId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Gagal memperbarui status.' });
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? data.booking : b))
      );
      setFeedback({
        type: 'success',
        text: `Status ${data.booking.invoiceCode} diperbarui menjadi ${newStatus}.`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'Terjadi gangguan koneksi.' });
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const openCreateStudio = () => {
    setEditingStudioId(null);
    setStudioForm(EMPTY_STUDIO_FORM);
    setStudioFormOpen(true);
    setFeedback(null);
  };

  const openEditStudio = (studio: Studio) => {
    setEditingStudioId(studio.id);
    setStudioForm({
      name: studio.name,
      category: studio.category,
      pricePerHour: String(studio.pricePerHour),
      capacity: studio.capacity,
      description: studio.description,
      facilitiesText: studio.facilities.join(', '),
      imageUrl: studio.imageUrl,
      isActive: studio.isActive,
    });
    setStudioFormOpen(true);
    setFeedback(null);
  };

  const handleSaveStudio = async (e: FormEvent) => {
    e.preventDefault();
    setSavingStudio(true);
    setFeedback(null);

    const facilities = studioForm.facilitiesText
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: studioForm.name,
      category: studioForm.category,
      pricePerHour: Number(studioForm.pricePerHour),
      capacity: studioForm.capacity,
      description: studioForm.description,
      facilities,
      imageUrl: studioForm.imageUrl,
      isActive: studioForm.isActive,
    };

    try {
      const url = editingStudioId
        ? `/api/admin/studios/${editingStudioId}`
        : '/api/admin/studios';
      const method = editingStudioId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Gagal menyimpan data studio.' });
        return;
      }

      if (editingStudioId) {
        setStudios((prev) =>
          prev.map((s) => (s.id === editingStudioId ? data.studio : s))
        );
        setFeedback({ type: 'success', text: `Studio "${data.studio.name}" berhasil diperbarui.` });
      } else {
        setStudios((prev) => [...prev, data.studio]);
        setFeedback({ type: 'success', text: `Studio "${data.studio.name}" berhasil ditambahkan.` });
      }
      setStudioFormOpen(false);
      onStudiosChanged();
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menghubungi server.' });
    } finally {
      setSavingStudio(false);
    }
  };

  const handleDeleteStudio = async (studio: Studio) => {
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/studios/${studio.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Gagal menghapus studio.' });
        return;
      }
      setStudios((prev) => prev.filter((s) => s.id !== studio.id));
      setFeedback({ type: 'success', text: `Studio "${studio.name}" telah dihapus.` });
      onStudiosChanged();
    } catch {
      setFeedback({ type: 'error', text: 'Gagal menghubungi server.' });
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F140E] sm:text-3xl">
            Dashboard Pengelola Studio
          </h1>
          <p className="mt-1 text-sm text-[#4A3527]">
            Kelola seluruh reservasi masuk, verifikasi status pembayaran, serta atur daftar studio dan tarif sewa.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'bookings'
                ? 'bg-[#4E3424] hover:bg-[#3B2619] text-white'
                : 'text-[#4A3527] hover:text-[#1F140E]'
            }`}
          >
            Kelola Booking ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('studios')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'studios'
                ? 'bg-[#4E3424] hover:bg-[#3B2619] text-white'
                : 'text-[#4A3527] hover:text-[#1F140E]'
            }`}
          >
            Kelola Studio ({studios.length})
          </button>
        </div>
      </div>

      {/* 4-column Metric Grid */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5">
          <p className="text-xs font-medium text-[#5C4434]">Total Reservasi</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1F140E] tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5">
          <p className="text-xs font-medium text-[#5C4434]">Menunggu Konfirmasi</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-800 tabular-nums">
            {metrics.pending}
          </p>
        </div>
        <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5">
          <p className="text-xs font-medium text-[#5C4434]">Dikonfirmasi &amp; Lunas</p>
          <p className="mt-2 font-mono text-2xl font-bold text-cyan-900 tabular-nums">
            {metrics.confirmedOrPaid}
          </p>
        </div>
        <div className="rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-5">
          <p className="text-xs font-medium text-[#5C4434]">Pendapatan Terkonfirmasi</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-900 tabular-nums">
            {formatRupiah(metrics.revenue)}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-cyan-700/35 bg-cyan-500/15 text-cyan-950'
              : 'border-rose-700/35 bg-rose-500/15 text-rose-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pesan"
            className="text-current opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {activeTab === 'bookings' ? (
        <div>
          <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-1">
              {(['Semua', ...BOOKING_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setBookingFilter(status)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    bookingFilter === status
                      ? 'bg-[#1F140E] text-[#F6EEE5]'
                      : 'text-[#4A3527] hover:text-[#1F140E]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5544]" />
              <input
                type="search"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Cari invoice, pemesan, atau studio..."
                className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] py-2 pl-10 pr-4 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2]">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#7B5E46]/20 text-xs font-semibold text-[#5C4434]">
                  <th className="px-4 py-3.5">Invoice</th>
                  <th className="px-4 py-3.5">Pemesan</th>
                  <th className="px-4 py-3.5">Studio &amp; Jadwal</th>
                  <th className="px-4 py-3.5 text-right">Total</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7B5E46]/15">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#5C4434]">
                      Memuat data reservasi...
                    </td>
                  </tr>
                ) : filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#5C4434]">
                      Tidak ada data booking yang sesuai filter.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => {
                    const tone = getStatusTone(b.status);
                    return (
                      <tr key={b.id} className="hover:bg-[#F6EEE5]/50">
                        <td className="px-4 py-3.5 align-top">
                          <div className="font-mono text-xs font-semibold text-violet-900 tabular-nums">
                            {b.invoiceCode}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#5C4434] tabular-nums">
                            {formatShortDate(b.bookingDate)}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <div className="font-semibold text-[#1F140E]">{b.customerName}</div>
                          <div className="mt-0.5 text-xs text-[#4A3527]">{b.customerEmail}</div>
                          <div className="mt-0.5 font-mono text-xs text-[#4A3527] tabular-nums">
                            {b.customerWhatsapp}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <div className="font-semibold text-[#1F140E]">{b.studioName}</div>
                          <div className="mt-0.5 font-mono text-xs text-[#3B291E] tabular-nums">
                            {b.timeSlots.join(', ')} ({b.totalHours} jam)
                          </div>
                          {b.notes && (
                            <div className="mt-1 text-xs text-[#5C4434] max-w-xs truncate">
                              Catatan: {b.notes}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 align-top text-right font-mono font-bold text-[#1F140E] tabular-nums">
                          {formatRupiah(b.totalPrice)}
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <select
                            aria-label={`Ubah status ${b.invoiceCode}`}
                            disabled={updatingBookingId === b.id}
                            value={b.status}
                            onChange={(e) =>
                              handleStatusChange(b.id, e.target.value as BookingStatus)
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-600 bg-[#F6EEE5] ${tone.border} ${tone.text}`}
                          >
                            {BOOKING_STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-[#F6EEE5] text-[#1F140E]">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-4 py-3.5 align-top text-right">
                          <button
                            type="button"
                            onClick={() => onViewInvoice(b)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#7B5E46]/30 bg-[#F6EEE5] px-3 py-1.5 text-xs font-semibold text-[#1F140E] hover:bg-white whitespace-nowrap shrink-0"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Invoice
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#1F140E]">
              Daftar Ruangan Studio
            </h2>
            <button
              type="button"
              onClick={openCreateStudio}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Tambah Studio Baru
            </button>
          </div>

          {studioFormOpen && (
            <div className="mb-8 rounded-2xl border border-violet-700/35 bg-[#EDE0D2] p-6">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#1F140E]">
                  {editingStudioId ? 'Edit Data Studio' : 'Tambah Studio Musik Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setStudioFormOpen(false)}
                  className="text-[#5C4434] hover:text-[#1F140E]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveStudio} className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Nama Studio
                  </label>
                  <input
                    type="text"
                    required
                    value={studioForm.name}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Contoh: Studio E — Acoustic Session"
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Kategori
                  </label>
                  <input
                    type="text"
                    required
                    value={studioForm.category}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, category: e.target.value }))
                    }
                    placeholder="Latihan Band / Recording"
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Harga Sewa per Jam (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={10000}
                    step={5000}
                    value={studioForm.pricePerHour}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, pricePerHour: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 font-mono text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Kapasitas
                  </label>
                  <input
                    type="text"
                    required
                    value={studioForm.capacity}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, capacity: e.target.value }))
                    }
                    placeholder="Maks. 6 Musisi"
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Deskripsi Studio
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={studioForm.description}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="Jelaskan karakter akustik dan keunggulan ruangan..."
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Fasilitas &amp; Peralatan (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    required
                    value={studioForm.facilitiesText}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, facilitiesText: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#3B291E]">
                    Preset Foto Studio
                  </label>
                  <select
                    value={studioForm.imageUrl}
                    onChange={(e) =>
                      setStudioForm((p) => ({ ...p, imageUrl: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-3.5 py-2.5 text-sm text-[#1F140E] focus:border-violet-600 focus:outline-none"
                  >
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#1F140E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={studioForm.isActive}
                      onChange={(e) =>
                        setStudioForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-[#7B5E46]/40 bg-[#F6EEE5] accent-violet-700"
                    />
                    Aktif (Tampilkan ke Pelanggan)
                  </label>
                </div>

                <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudioFormOpen(false)}
                    className="rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-xs font-semibold text-[#3B291E] hover:bg-white"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingStudio}
                    className="rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {savingStudio ? 'Menyimpan...' : 'Simpan Studio'}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {studios.map((studio) => (
              <div
                key={studio.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#7B5E46]/25 bg-[#EDE0D2] sm:flex-row"
              >
                <div className="sm:w-44 shrink-0 bg-[#DFCBB6]">
                  <StudioImage
                    src={studio.imageUrl}
                    alt={studio.name}
                    className="h-44 w-full object-cover sm:h-full"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#5C4434]">{studio.category}</span>
                      <span
                        className={
                          studio.isActive ? 'text-emerald-900 font-semibold' : 'text-[#6E5544]'
                        }
                      >
                        {studio.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-[#1F140E]">
                      {studio.name}
                    </h3>
                    <p className="mt-1 font-mono text-sm font-bold text-violet-900 tabular-nums">
                      {formatRupiah(studio.pricePerHour)} / jam
                    </p>
                    <p className="mt-2 line-clamp-2 text-xs text-[#4A3527]">
                      {studio.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2 pt-3 border-t border-[#7B5E46]/20">
                    <button
                      type="button"
                      onClick={() => openEditStudio(studio)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#7B5E46]/30 bg-[#F6EEE5] px-3 py-1.5 text-xs font-semibold text-[#1F140E] hover:bg-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudio(studio)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-700/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-500/25"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
