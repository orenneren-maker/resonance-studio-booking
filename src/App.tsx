import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AuthView } from './components/AuthView.tsx';
import { BookingWorkspace } from './components/BookingWorkspace.tsx';
import { CustomerHistoryView } from './components/CustomerHistoryView.tsx';
import { InvoiceView } from './components/InvoiceView.tsx';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { StudioImage } from './components/StudioImage.tsx';
import { formatRupiah, getTodayIso } from './utils/format.ts';
import type { BookingWithDetails, PublicUser, Studio, UserRole } from './types.ts';

interface AuthSession {
  token: string;
  user: PublicUser;
}

export default function App() {
  const [customerSession, setCustomerSession] = useState<AuthSession | null>(null);
  const [adminSession, setAdminSession] = useState<AuthSession | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('pelanggan');
  const [authInitialRole, setAuthInitialRole] = useState<UserRole>('pelanggan');

  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@studio.com');
  const [adminWhatsapp, setAdminWhatsapp] = useState('6281234567890');

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [studios, setStudios] = useState<Studio[]>([]);
  const [loadingStudios, setLoadingStudios] = useState(true);

  // Booking selection state preserved across Auth redirect
  const [selectedStudioId, setSelectedStudioId] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [pendingBookingRedirect, setPendingBookingRedirect] = useState(false);

  // Customer history & active invoice
  const [myBookings, setMyBookings] = useState<BookingWithDetails[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<BookingWithDetails | null>(null);
  const [invoiceBackView, setInvoiceBackView] = useState<AppView>('history');

  const activeSession =
    activeRole === 'admin'
      ? adminSession ?? customerSession
      : customerSession ?? adminSession;

  const bookingSession = customerSession ?? adminSession;

  const loadPublicData = useCallback(async () => {
    try {
      const [configRes, adminStatusRes, studiosRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/auth/admin-status'),
        fetch('/api/studios'),
      ]);

      if (configRes.ok) {
        const cfg = await configRes.json();
        if (cfg.whatsappNumber) setAdminWhatsapp(cfg.whatsappNumber);
      }
      if (adminStatusRes.ok) {
        const st = await adminStatusRes.json();
        setNeedsAdminSetup(Boolean(st.needsAdminSetup));
        if (st.adminEmail) setAdminEmail(st.adminEmail);
      }
      if (studiosRes.ok) {
        const sData = await studiosRes.json();
        const list: Studio[] = sData.studios || [];
        setStudios(list);
        if (list.length > 0) {
          setSelectedStudioId((prev) =>
            list.some((s) => s.id === prev) ? prev : list[0].id
          );
        }
      }
    } finally {
      setLoadingStudios(false);
    }
  }, []);

  const loadMyBookings = useCallback(async (token: string) => {
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/bookings/my', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyBookings(data.bookings || []);
      }
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (customerSession) {
      loadMyBookings(customerSession.token);
    } else {
      setMyBookings([]);
    }
  }, [customerSession, loadMyBookings]);

  const scrollToElement = (id: string) => {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleOpenRoleAuth = (role: UserRole) => {
    setAuthInitialRole(role);
    setCurrentView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView, anchorId?: string) => {
    if (view === 'admin') {
      if (!adminSession) {
        handleOpenRoleAuth('admin');
        return;
      }
      setActiveRole('admin');
    } else if (view === 'history') {
      if (!customerSession) {
        handleOpenRoleAuth('pelanggan');
        return;
      }
      setActiveRole('pelanggan');
    } else if (view === 'home') {
      if (customerSession) {
        setActiveRole('pelanggan');
      }
    }

    setCurrentView(view);
    if (view === 'home' && anchorId) {
      scrollToElement(anchorId);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAuthSuccess = (token: string, loggedUser: PublicUser) => {
    const newSession: AuthSession = { token, user: loggedUser };

    if (loggedUser.role === 'admin') {
      setAdminSession(newSession);
      setActiveRole('admin');
      setPendingBookingRedirect(false);
      setCurrentView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setCustomerSession(newSession);
    setActiveRole('pelanggan');

    if (pendingBookingRedirect) {
      setPendingBookingRedirect(false);
      setCurrentView('home');
      scrollToElement('booking');
      return;
    }

    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchSession = (role: UserRole) => {
    if (role === 'admin' && adminSession) {
      setActiveRole('admin');
      setCurrentView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (role === 'pelanggan' && customerSession) {
      setActiveRole('pelanggan');
      setCurrentView('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogoutRole = (role: UserRole) => {
    const targetSession = role === 'admin' ? adminSession : customerSession;
    if (targetSession) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${targetSession.token}` },
      }).catch(() => undefined);
    }

    if (role === 'admin') {
      setAdminSession(null);
      if (customerSession) {
        setActiveRole('pelanggan');
        if (currentView === 'admin') {
          setCurrentView('home');
        }
      } else {
        setCurrentView('home');
      }
    } else {
      setCustomerSession(null);
      setMyBookings([]);
      if (adminSession) {
        setActiveRole('admin');
        if (currentView === 'history') {
          setCurrentView('admin');
        }
      } else {
        setCurrentView('home');
      }
    }
  };

  const handleLogoutActive = () => {
    if (currentView === 'admin' && adminSession) {
      handleLogoutRole('admin');
      return;
    }
    if (activeSession) {
      handleLogoutRole(activeSession.user.role);
    }
  };

  const handleToggleSlot = (slot: string) => {
    setSelectedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot].sort()
    );
  };

  const handleBookingCreated = (booking: BookingWithDetails) => {
    if (customerSession && booking.userId === customerSession.user.id) {
      setMyBookings((prev) => [booking, ...prev]);
    }
    setActiveInvoice(booking);
    setInvoiceBackView(customerSession ? 'history' : 'home');
    setCurrentView('invoice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!customerSession) return;
    const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerSession.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setMyBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? data.booking : b))
      );
    }
  };

  const handleChooseStudioFromCatalog = (studioId: number) => {
    setSelectedStudioId(studioId);
    setSelectedSlots([]);
    scrollToElement('booking');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#D8C1AA] text-[#1F140E]">
      <Navbar
        activeUser={activeSession?.user ?? null}
        customerLoggedIn={Boolean(customerSession)}
        adminLoggedIn={Boolean(adminSession)}
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenRoleAuth={handleOpenRoleAuth}
        onLogoutActive={handleLogoutActive}
      />

      <main className="flex-1">
        {currentView === 'auth' && (
          <AuthView
            initialRole={authInitialRole}
            needsAdminSetup={needsAdminSetup}
            adminEmail={adminEmail}
            customerSession={customerSession}
            adminSession={adminSession}
            onAuthSuccess={handleAuthSuccess}
            onSwitchSession={handleSwitchSession}
            onLogoutRole={handleLogoutRole}
            onAdminSetupCompleted={() => setNeedsAdminSetup(false)}
            onCancel={() => handleNavigate('home')}
          />
        )}

        {currentView === 'invoice' && activeInvoice && (
          <InvoiceView
            booking={activeInvoice}
            adminWhatsapp={adminWhatsapp}
            backLabel={
              invoiceBackView === 'admin'
                ? 'Kembali ke Dashboard Admin'
                : invoiceBackView === 'history'
                ? 'Lihat Riwayat Booking'
                : 'Kembali ke Beranda'
            }
            onBack={() => handleNavigate(invoiceBackView)}
          />
        )}

        {currentView === 'history' && customerSession && (
          <CustomerHistoryView
            bookings={myBookings}
            loading={loadingHistory}
            adminWhatsapp={adminWhatsapp}
            onViewInvoice={(booking) => {
              setActiveInvoice(booking);
              setInvoiceBackView('history');
              setCurrentView('invoice');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onCancelBooking={handleCancelBooking}
            onGoBooking={() => handleNavigate('home', 'booking')}
          />
        )}

        {currentView === 'admin' && (
          adminSession ? (
            <AdminDashboardView
              authToken={adminSession.token}
              onViewInvoice={(booking) => {
                setActiveInvoice(booking);
                setInvoiceBackView('admin');
                setCurrentView('invoice');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onStudiosChanged={loadPublicData}
            />
          ) : (
            <section className="mx-auto max-w-lg px-4 py-16 text-center">
              <div className="rounded-2xl border border-rose-700/30 bg-[#EDE0D2] p-8">
                <ShieldAlert className="mx-auto h-10 w-10 text-rose-700" />
                <h1 className="mt-4 font-display text-xl font-bold text-[#1F140E]">
                  Akses Khusus Pengelola
                </h1>
                <p className="mt-2 text-sm text-[#4A3527]">
                  Silakan masuk melalui tab Masuk sebagai Admin untuk membuka Dashboard Pengelola.
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenRoleAuth('admin')}
                  className="mt-6 rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-5 py-2.5 text-xs font-semibold text-[#FDF8F3]"
                >
                  Masuk sebagai Admin
                </button>
              </div>
            </section>
          )
        )}

        {currentView === 'home' && (
          <>
            {/* Hero Section */}
            <section className="border-b border-[#7B5E46]/20 bg-gradient-to-b from-[#DFCBB6] to-[#D8C1AA]">
              <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-stretch">
                  <div className="flex flex-col justify-center lg:col-span-6">
                    <p className="text-xs font-semibold tracking-wide text-violet-900">
                      Resonance Music Studio · Jakarta Selatan
                    </p>
                    <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-[#1F140E] text-balance sm:text-4xl lg:text-5xl">
                      Ruang Akustik Presisi untuk Setiap Sesi Rekaman &amp; Latihan
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-[#3B291E]">
                      Cek ketersediaan jadwal secara real-time tanpa risiko bentrok, hitung total biaya sewa otomatis per jam, dan konfirmasi sesi band Anda langsung melalui WhatsApp.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => scrollToElement('booking')}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-6 py-3.5 text-sm font-semibold text-[#FDF8F3] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Calendar className="h-4 w-4" />
                        Pilih Studio &amp; Jadwal
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          customerSession
                            ? handleNavigate('history')
                            : handleOpenRoleAuth('pelanggan')
                        }
                        className="rounded-xl border border-[#7B5E46]/30 bg-[#EDE0D2] px-5 py-3.5 text-sm font-semibold text-[#1F140E] hover:bg-[#F6EEE5] whitespace-nowrap shrink-0"
                      >
                        {customerSession ? 'Riwayat Booking Saya' : 'Masuk Pelanggan / Admin'}
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="relative h-full min-h-[260px] overflow-hidden rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2]">
                      <StudioImage
                        src="/src/assets/images/hero_music_studio_1796444353275.jpg"
                        alt="Control room dan ruang akustik Resonance Studio"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* 4-Column Spec Strip */}
                <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#7B5E46]/20 pt-8 lg:grid-cols-4">
                  <div>
                    <div className="font-mono text-lg font-bold text-[#1F140E] tabular-nums">
                      {studios.length} Studio
                    </div>
                    <div className="mt-1 text-xs text-[#4A3527]">
                      Ruang rehearsal, vokal, hingga mastering
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold text-cyan-900 tabular-nums">
                      09:00 – 22:00
                    </div>
                    <div className="mt-1 text-xs text-[#4A3527]">
                      Slot per jam fleksibel setiap hari
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold text-[#1F140E]">
                      Anti-Bentrok
                    </div>
                    <div className="mt-1 text-xs text-[#4A3527]">
                      Slot terisi otomatis terkunci di kalender
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-lg font-bold text-violet-900">
                      Invoice Instan
                    </div>
                    <div className="mt-1 text-xs text-[#4A3527]">
                      Terhubung langsung dengan konfirmasi WhatsApp
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Studio Catalog */}
            <section id="studios" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
              <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1F140E] sm:text-3xl">
                    Pilihan Studio Musik
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4A3527]">
                    Setiap ruangan dirawat dengan kalibrasi akustik rutin dan instrumen siap pakai.
                  </p>
                </div>
              </div>

              {loadingStudios ? (
                <div className="grid gap-6 md:grid-cols-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-96 animate-pulse rounded-2xl border border-[#7B5E46]/20 bg-[#EDE0D2]"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {studios.map((studio) => (
                    <article
                      key={studio.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#DFCBB6]">
                        <StudioImage
                          src={studio.imageUrl}
                          alt={studio.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C4434]">
                            <span className="font-semibold text-violet-900">
                              {studio.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{studio.capacity}</span>
                          </div>

                          <div className="mt-2 flex items-baseline justify-between gap-4">
                            <h3 className="font-display text-xl font-bold text-[#1F140E]">
                              {studio.name}
                            </h3>
                            <span className="font-mono text-base font-bold text-violet-900 tabular-nums whitespace-nowrap shrink-0">
                              {formatRupiah(studio.pricePerHour)}
                              <span className="text-xs font-normal text-[#5C4434]">
                                /jam
                              </span>
                            </span>
                          </div>

                          <p className="mt-2.5 text-sm leading-relaxed text-[#3B291E]">
                            {studio.description}
                          </p>

                          <ul className="mt-4 grid gap-1.5 sm:grid-cols-2 text-xs text-[#3B291E]">
                            {studio.facilities.map((item) => (
                              <li key={item} className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-700" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-6 border-t border-[#7B5E46]/20 pt-4">
                          <button
                            type="button"
                            onClick={() => handleChooseStudioFromCatalog(studio.id)}
                            className="w-full rounded-xl bg-[#4E3424] hover:bg-[#3B2619] px-4 py-2.5 text-xs font-semibold text-[#FDF8F3] transition-colors"
                          >
                            Booking {studio.name.split('—')[0].trim()}
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Interactive Booking Section */}
            <div className="border-t border-[#7B5E46]/20 bg-[#CEB399]">
              <BookingWorkspace
                studios={studios}
                selectedStudioId={selectedStudioId}
                onSelectStudio={setSelectedStudioId}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                selectedSlots={selectedSlots}
                onToggleSlot={handleToggleSlot}
                onClearSlots={() => setSelectedSlots([])}
                user={bookingSession?.user ?? null}
                authToken={bookingSession?.token ?? null}
                onRequireLogin={() => {
                  setPendingBookingRedirect(true);
                  handleOpenRoleAuth('pelanggan');
                }}
                onBookingCreated={handleBookingCreated}
              />
            </div>
          </>
        )}
      </main>

      <footer className="no-print border-t border-[#7B5E46]/20 bg-[#C7AA8E] py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 text-xs text-[#3B291E] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="font-display font-bold text-[#1F140E]">
            Resonance Music Studio
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>Jam Operasional: 09:00 – 22:00 WIB</span>
            <span aria-hidden="true">·</span>
            <span>Skema MySQL tersedia di database/schema.sql</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
