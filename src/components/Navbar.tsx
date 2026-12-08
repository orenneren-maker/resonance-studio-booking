import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PublicUser, UserRole } from '../types.ts';

export type AppView = 'home' | 'history' | 'admin' | 'auth' | 'invoice';

interface NavbarProps {
  activeUser: PublicUser | null;
  customerLoggedIn: boolean;
  adminLoggedIn: boolean;
  currentView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  onOpenRoleAuth: (role: UserRole) => void;
  onLogoutActive: () => void;
}

export function Navbar({
  activeUser,
  customerLoggedIn,
  adminLoggedIn,
  currentView,
  onNavigate,
  onOpenRoleAuth,
  onLogoutActive,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (view: AppView, anchorId?: string) => {
    setMobileOpen(false);
    onNavigate(view, anchorId);
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#7B5E46]/20 bg-[#E6D4C2]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-display text-lg font-bold tracking-tight text-[#1F140E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3424] rounded"
        >
          Resonance
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links (instant role switching without logout) */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A3527]"
        >
          <button
            type="button"
            onClick={() => handleNavClick('home', 'studios')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1F140E] ${
              currentView === 'home' ? 'text-[#1F140E] font-semibold' : 'text-[#4A3527]'
            }`}
          >
            Daftar Studio
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'booking')}
            className="whitespace-nowrap shrink-0 text-[#4A3527] transition-colors hover:text-[#1F140E]"
          >
            Jadwal &amp; Booking
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              if (customerLoggedIn) {
                onNavigate('history');
              } else {
                onOpenRoleAuth('pelanggan');
              }
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1F140E] ${
              currentView === 'history' ? 'text-[#4E3424] font-semibold underline underline-offset-4' : 'text-[#4A3527]'
            }`}
          >
            Riwayat Saya
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              if (adminLoggedIn) {
                onNavigate('admin');
              } else {
                onOpenRoleAuth('admin');
              }
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#1F140E] ${
              currentView === 'admin' ? 'text-[#4E3424] font-semibold underline underline-offset-4' : 'text-[#4A3527]'
            }`}
          >
            Dashboard Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {activeUser ? (
            <div className="hidden md:flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenRoleAuth(activeUser.role)}
                className="text-xs font-medium text-[#3B291E] hover:text-[#1F140E] max-w-[170px] truncate"
              >
                {activeUser.role === 'admin' ? 'Admin' : 'Pelanggan'} · {activeUser.fullName}
              </button>
              <button
                type="button"
                onClick={onLogoutActive}
                className="whitespace-nowrap shrink-0 rounded-lg border border-[#7B5E46]/30 bg-[#F6EEE5] px-4 py-2 text-xs font-semibold text-[#1F140E] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3424]"
              >
                Keluar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('auth')}
              className="hidden md:inline-flex whitespace-nowrap shrink-0 rounded-lg bg-[#4E3424] hover:bg-[#3B2619] px-4 py-2 text-xs font-semibold text-[#FDF8F3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4E3424]"
            >
              Masuk / Daftar
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[#7B5E46]/30 text-[#1F140E] hover:bg-[#F6EEE5]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#7B5E46]/20 bg-[#EDE0D2] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNavClick('home', 'studios')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#1F140E] hover:bg-[#DFCBB6]"
            >
              Daftar Studio
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('home', 'booking')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#1F140E] hover:bg-[#DFCBB6]"
            >
              Jadwal &amp; Booking
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (customerLoggedIn) {
                  onNavigate('history');
                } else {
                  onOpenRoleAuth('pelanggan');
                }
              }}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#4E3424] hover:bg-[#DFCBB6]"
            >
              {customerLoggedIn ? 'Riwayat Saya' : 'Masuk Pelanggan'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (adminLoggedIn) {
                  onNavigate('admin');
                } else {
                  onOpenRoleAuth('admin');
                }
              }}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#4E3424] hover:bg-[#DFCBB6]"
            >
              {adminLoggedIn ? 'Dashboard Admin' : 'Masuk Admin'}
            </button>
            <div className="mt-1 border-t border-[#7B5E46]/20 pt-2">
              {activeUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogoutActive();
                  }}
                  className="w-full rounded-lg border border-rose-700/30 bg-rose-500/10 px-3 py-2.5 text-left text-sm font-semibold text-rose-900 hover:bg-rose-500/20"
                >
                  Keluar ({activeUser.role === 'admin' ? 'Admin' : 'Pelanggan'}: {activeUser.fullName})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleNavClick('auth')}
                  className="w-full rounded-lg bg-[#4E3424] hover:bg-[#3B2619] px-4 py-2.5 text-center text-sm font-semibold text-[#FDF8F3]"
                >
                  Masuk / Daftar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
