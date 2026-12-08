import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, UserCheck, Users } from 'lucide-react';
import type { PublicUser, UserRole } from '../types.ts';

interface AuthSession {
  token: string;
  user: PublicUser;
}

interface AuthViewProps {
  initialRole?: UserRole;
  needsAdminSetup: boolean;
  adminEmail: string;
  customerSession: AuthSession | null;
  adminSession: AuthSession | null;
  onAuthSuccess: (token: string, user: PublicUser) => void;
  onSwitchSession: (role: UserRole) => void;
  onLogoutRole: (role: UserRole) => void;
  onAdminSetupCompleted: () => void;
  onCancel: () => void;
}

export function AuthView({
  initialRole = 'pelanggan',
  needsAdminSetup,
  adminEmail,
  customerSession,
  adminSession,
  onAuthSuccess,
  onSwitchSession,
  onLogoutRole,
  onAdminSetupCompleted,
  onCancel,
}: AuthViewProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [customerMode, setCustomerMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);

  // Pelanggan Login
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPassword, setCustomerPassword] = useState('');

  // Pelanggan Register
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // Admin Login
  const [adminLoginEmail, setAdminLoginEmail] = useState(adminEmail || 'admin@studio.com');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');

  // First-run admin setup
  const [adminNewPassword, setAdminNewPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRole(initialRole);
    setErrorMsg(null);
  }, [initialRole]);

  const handleRoleLoginSubmit = async (e: FormEvent, role: UserRole) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const email = role === 'admin' ? adminLoginEmail : customerEmail;
    const password = role === 'admin' ? adminLoginPassword : customerPassword;

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, expectedRole: role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal masuk. Periksa kembali email dan password Anda.');
        return;
      }
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg('Koneksi ke server terputus. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (regPassword !== regConfirm) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email: regEmail,
          whatsapp,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Pendaftaran gagal. Periksa data Anda.');
        return;
      }
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg('Koneksi ke server terputus. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (adminNewPassword.length < 6) {
      setErrorMsg('Password admin minimal 6 karakter.');
      return;
    }
    if (adminNewPassword !== adminConfirmPassword) {
      setErrorMsg('Konfirmasi password admin tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/setup-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminNewPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengaktifkan akun admin.');
        return;
      }
      onAdminSetupCompleted();
      onAuthSuccess(data.token, data.user);
    } catch {
      setErrorMsg('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F140E] sm:text-3xl">
            Akses Akun Studio
          </h1>
          <p className="mt-1 text-sm text-[#4A3527]">
            Pilih masuk sebagai Pelanggan atau Admin. Keduanya dapat aktif bersamaan tanpa perlu keluar akun.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-[#5C4434] hover:text-[#1F140E] whitespace-nowrap shrink-0"
        >
          Kembali
        </button>
      </div>

      {/* 2 Pilihan Akses: Pelanggan vs Admin */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setSelectedRole('pelanggan');
            setErrorMsg(null);
          }}
          className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
            selectedRole === 'pelanggan'
              ? 'border-[#4E3424] bg-[#EDE0D2] ring-1 ring-[#4E3424]/40'
              : 'border-[#7B5E46]/25 bg-[#E6D4C2] hover:bg-[#EDE0D2]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                selectedRole === 'pelanggan'
                  ? 'bg-[#4E3424] text-[#FDF8F3]'
                  : 'bg-[#D8C1AA] text-[#3B291E]'
              }`}
            >
              <Users className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-[#1F140E]">
                1. Masuk sebagai Pelanggan
              </div>
              <div className="mt-0.5 text-xs text-[#4A3527]">
                {customerSession
                  ? `Aktif: ${customerSession.user.fullName}`
                  : 'Booking jadwal studio, lihat riwayat & invoice'}
              </div>
            </div>
          </div>
          {customerSession && (
            <span className="text-[11px] font-semibold text-emerald-900 shrink-0">
              Aktif
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setSelectedRole('admin');
            setErrorMsg(null);
          }}
          className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-all ${
            selectedRole === 'admin'
              ? 'border-[#4E3424] bg-[#EDE0D2] ring-1 ring-[#4E3424]/40'
              : 'border-[#7B5E46]/25 bg-[#E6D4C2] hover:bg-[#EDE0D2]'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                selectedRole === 'admin'
                  ? 'bg-[#4E3424] text-[#FDF8F3]'
                  : 'bg-[#D8C1AA] text-[#3B291E]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-[#1F140E]">
                2. Masuk sebagai Admin
              </div>
              <div className="mt-0.5 text-xs text-[#4A3527]">
                {adminSession
                  ? `Aktif: ${adminSession.user.fullName}`
                  : 'Kelola seluruh booking, status & data studio'}
              </div>
            </div>
          </div>
          {adminSession && (
            <span className="text-[11px] font-semibold text-emerald-900 shrink-0">
              Aktif
            </span>
          )}
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-700/35 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-900"
        >
          {errorMsg}
        </div>
      )}

      {/* Panel 1: Pelanggan */}
      {selectedRole === 'pelanggan' && (
        <div className="rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-6 sm:p-8">
          {customerSession ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-5 w-5 text-emerald-800 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1F140E]">
                    Sesi Pelanggan Sudah Aktif
                  </h2>
                  <p className="mt-1 text-sm text-[#3B291E]">
                    Masuk sebagai <span className="font-semibold">{customerSession.user.fullName}</span>{' '}
                    ({customerSession.user.email})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSwitchSession('pelanggan')}
                  className="rounded-xl bg-[#4E3424] px-4 py-2.5 text-xs font-semibold text-[#FDF8F3] hover:bg-[#3B2619]"
                >
                  Buka Booking &amp; Riwayat
                </button>
                <button
                  type="button"
                  onClick={() => onLogoutRole('pelanggan')}
                  className="rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-xs font-semibold text-[#1F140E] hover:bg-white"
                >
                  Ganti / Keluar Akun Pelanggan
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-[#D8C1AA] p-1 border border-[#7B5E46]/20 max-w-sm">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('login');
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                    customerMode === 'login'
                      ? 'bg-[#4E3424] text-[#FDF8F3]'
                      : 'text-[#3B291E] hover:text-[#1F140E]'
                  }`}
                >
                  Masuk Pelanggan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('register');
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg py-2 text-sm font-semibold transition-colors ${
                    customerMode === 'register'
                      ? 'bg-[#4E3424] text-[#FDF8F3]'
                      : 'text-[#3B291E] hover:text-[#1F140E]'
                  }`}
                >
                  Daftar Baru
                </button>
              </div>

              {customerMode === 'login' ? (
                <form
                  onSubmit={(e) => handleRoleLoginSubmit(e, 'pelanggan')}
                  className="space-y-4 max-w-md"
                >
                  <div>
                    <label
                      htmlFor="customer-email"
                      className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                    >
                      Email Pelanggan
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer-password"
                      className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="customer-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={customerPassword}
                        onChange={(e) => setCustomerPassword(e.target.value)}
                        placeholder="Masukkan password"
                        className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 pr-11 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C4434] hover:text-[#1F140E]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619] disabled:opacity-50"
                  >
                    {loading ? 'Memproses...' : 'Masuk sebagai Pelanggan'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reg-fullname"
                      className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="reg-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Dimas Aditya"
                      className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-email"
                        className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                      >
                        Email
                      </label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="dimas@band.id"
                        className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-whatsapp"
                        className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                      >
                        Nomor WhatsApp
                      </label>
                      <input
                        id="reg-whatsapp"
                        type="tel"
                        required
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="081234567890"
                        className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reg-password"
                        className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                      >
                        Password (min. 6 karakter)
                      </label>
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                      >
                        Konfirmasi Password
                      </label>
                      <input
                        id="reg-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        placeholder="Ulangi password"
                        className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619] disabled:opacity-50"
                  >
                    {loading ? 'Mendaftarkan...' : 'Daftar & Masuk sebagai Pelanggan'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      )}

      {/* Panel 2: Admin */}
      {selectedRole === 'admin' && (
        <div className="rounded-2xl border border-[#7B5E46]/25 bg-[#EDE0D2] p-6 sm:p-8">
          {adminSession ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-800 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1F140E]">
                    Sesi Admin Sudah Aktif
                  </h2>
                  <p className="mt-1 text-sm text-[#3B291E]">
                    Masuk sebagai <span className="font-semibold">{adminSession.user.fullName}</span>{' '}
                    ({adminSession.user.email})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSwitchSession('admin')}
                  className="rounded-xl bg-[#4E3424] px-4 py-2.5 text-xs font-semibold text-[#FDF8F3] hover:bg-[#3B2619]"
                >
                  Buka Dashboard Admin
                </button>
                <button
                  type="button"
                  onClick={() => onLogoutRole('admin')}
                  className="rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-xs font-semibold text-[#1F140E] hover:bg-white"
                >
                  Keluar Sesi Admin
                </button>
              </div>
            </div>
          ) : needsAdminSetup ? (
            <div className="max-w-md">
              <div className="mb-3 flex items-center gap-2 text-[#4E3424]">
                <ShieldCheck className="h-5 w-5 shrink-0" />
                <h2 className="font-display text-lg font-bold text-[#1F140E]">
                  Aktivasi Admin Pertama Kali
                </h2>
              </div>
              <p className="mb-5 text-sm leading-relaxed text-[#3B291E]">
                Belum ada password admin yang diatur. Tetapkan password untuk akun{' '}
                <span className="font-mono font-semibold text-[#1F140E]">{adminEmail}</span> untuk membuka Dashboard Admin.
              </p>

              <form onSubmit={handleAdminSetupSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-setup-pass"
                    className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                  >
                    Password Admin Baru
                  </label>
                  <div className="relative">
                    <input
                      id="admin-setup-pass"
                      type="password"
                      required
                      minLength={6}
                      value={adminNewPassword}
                      onChange={(e) => setAdminNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 pr-10 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                    />
                    <KeyRound className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5544]" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-setup-confirm"
                    className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                  >
                    Ulangi Password Admin
                  </label>
                  <input
                    id="admin-setup-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="Konfirmasi password admin"
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619] disabled:opacity-50"
                >
                  {loading ? 'Menyimpan...' : 'Aktifkan & Masuk sebagai Admin'}
                </button>
              </form>
            </div>
          ) : (
            <form
              onSubmit={(e) => handleRoleLoginSubmit(e, 'admin')}
              className="space-y-4 max-w-md"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-[#1F140E]">
                  Masuk Pengelola Studio (Admin)
                </h2>
                <p className="mt-1 text-xs text-[#4A3527]">
                  Sesi Pelanggan yang sedang aktif tidak akan terhapus saat Anda masuk ke Admin.
                </p>
              </div>

              <div>
                <label
                  htmlFor="admin-login-email"
                  className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                >
                  Email Admin
                </label>
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={adminLoginEmail}
                  onChange={(e) => setAdminLoginEmail(e.target.value)}
                  placeholder="admin@studio.com"
                  className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="mb-1.5 block text-xs font-semibold text-[#3B291E]"
                >
                  Password Admin
                </label>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={adminLoginPassword}
                    onChange={(e) => setAdminLoginPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full rounded-xl border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2.5 pr-11 text-sm text-[#1F140E] placeholder-[#8A6D57] focus:border-[#4E3424] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C4434] hover:text-[#1F140E]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619] disabled:opacity-50"
              >
                {loading ? 'Memproses...' : 'Masuk sebagai Admin'}
              </button>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
