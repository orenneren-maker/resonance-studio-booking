import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { loginWithRole, registerCustomer } from '../services/localStore.ts';
import type { PublicUser, UserRole } from '../types.ts';

interface AuthViewProps {
  initialRole?: UserRole;
  customerUser: PublicUser | null;
  adminUser: PublicUser | null;
  onAuthSuccess: (user: PublicUser) => void;
  onSwitchSession: (role: UserRole) => void;
  onLogoutRole: (role: UserRole) => void;
  onCancel: () => void;
}

export function AuthView({
  initialRole = 'pelanggan',
  customerUser,
  adminUser,
  onAuthSuccess,
  onSwitchSession,
  onLogoutRole,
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
  const [adminLoginEmail, setAdminLoginEmail] = useState('admin@studio.com');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRole(initialRole);
    setErrorMsg(null);
  }, [initialRole]);

  const handleRoleLoginSubmit = (e: FormEvent, role: UserRole) => {
    e.preventDefault();
    setErrorMsg(null);

    const email = role === 'admin' ? adminLoginEmail : customerEmail;
    const password = role === 'admin' ? adminLoginPassword : customerPassword;

    const result = loginWithRole({ email, password, expectedRole: role });
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    onAuthSuccess(result.user);
  };

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (regPassword !== regConfirm) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    const result = registerCustomer({
      fullName,
      email: regEmail,
      whatsapp,
      password: regPassword,
    });

    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }

    onAuthSuccess(result.user);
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
                {customerUser
                  ? `Aktif: ${customerUser.fullName}`
                  : 'Booking jadwal studio, lihat riwayat & invoice'}
              </div>
            </div>
          </div>
          {customerUser && (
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
                {adminUser
                  ? `Aktif: ${adminUser.fullName}`
                  : 'Kelola booking, status, data pelanggan & studio'}
              </div>
            </div>
          </div>
          {adminUser && (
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
          {customerUser ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-5 w-5 text-emerald-800 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1F140E]">
                    Sesi Pelanggan Sudah Aktif
                  </h2>
                  <p className="mt-1 text-sm text-[#3B291E]">
                    Masuk sebagai <span className="font-semibold">{customerUser.fullName}</span>{' '}
                    ({customerUser.email})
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
                <div className="grid gap-8 md:grid-cols-12 items-start">
                  <form
                    onSubmit={(e) => handleRoleLoginSubmit(e, 'pelanggan')}
                    className="space-y-4 md:col-span-7"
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
                      className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619]"
                    >
                      Masuk sebagai Pelanggan
                    </button>
                  </form>

                  <div className="md:col-span-5 rounded-xl border border-[#7B5E46]/25 bg-[#F6EEE5] p-4">
                    <p className="text-xs font-bold text-[#1F140E]">Akun Demo Pelanggan</p>
                    <p className="mt-1.5 text-xs text-[#4A3527]">
                      Gunakan akun contoh ini atau daftar akun baru melalui tab Daftar Baru:
                    </p>
                    <div className="mt-3 space-y-1 font-mono text-xs text-[#1F140E]">
                      <div>Email: rizky@band.id</div>
                      <div>Pass: band123</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerEmail('rizky@band.id');
                        setCustomerPassword('band123');
                        setErrorMsg(null);
                      }}
                      className="mt-3 w-full rounded-lg border border-[#7B5E46]/30 bg-[#EDE0D2] px-3 py-2 text-xs font-semibold text-[#1F140E] hover:bg-[#DFCBB6]"
                    >
                      Isi Otomatis Akun Demo
                    </button>
                  </div>
                </div>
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
                    className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619]"
                  >
                    Daftar &amp; Masuk sebagai Pelanggan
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
          {adminUser ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-800 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1F140E]">
                    Sesi Admin Sudah Aktif
                  </h2>
                  <p className="mt-1 text-sm text-[#3B291E]">
                    Masuk sebagai <span className="font-semibold">{adminUser.fullName}</span>{' '}
                    ({adminUser.email})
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
          ) : (
            <div className="grid gap-8 md:grid-cols-12 items-start">
              <form
                onSubmit={(e) => handleRoleLoginSubmit(e, 'admin')}
                className="space-y-4 md:col-span-7"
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
                  className="mt-2 w-full rounded-xl bg-[#4E3424] px-5 py-3 text-sm font-semibold text-[#FDF8F3] transition-colors hover:bg-[#3B2619]"
                >
                  Masuk sebagai Admin
                </button>
              </form>

              <div className="md:col-span-5 rounded-xl border border-[#7B5E46]/25 bg-[#F6EEE5] p-4">
                <p className="text-xs font-bold text-[#1F140E]">Akun Demo Admin</p>
                <p className="mt-1.5 text-xs text-[#4A3527]">
                  Gunakan kredensial default pengelola studio untuk membuka Dashboard Admin:
                </p>
                <div className="mt-3 space-y-1 font-mono text-xs text-[#1F140E]">
                  <div>Email: admin@studio.com</div>
                  <div>Pass: admin123</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdminLoginEmail('admin@studio.com');
                    setAdminLoginPassword('admin123');
                    setErrorMsg(null);
                  }}
                  className="mt-3 w-full rounded-lg border border-[#7B5E46]/30 bg-[#EDE0D2] px-3 py-2 text-xs font-semibold text-[#1F140E] hover:bg-[#DFCBB6]"
                >
                  Isi Otomatis Akun Admin
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
