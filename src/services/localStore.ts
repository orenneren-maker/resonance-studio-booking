import {
  OPERATIONAL_SLOTS,
  type Booking,
  type BookingStatus,
  type BookingWithDetails,
  type PublicUser,
  type Studio,
  type UserRole,
} from '../types.ts';

export const DEMO_ADMIN_WHATSAPP = '6281234567890';

interface StoredUser extends PublicUser {
  passwordHash: string;
}

interface LocalDatabase {
  nextUserId: number;
  nextStudioId: number;
  nextBookingId: number;
  users: StoredUser[];
  studios: Studio[];
  bookings: Booking[];
}

interface SavedSessionIds {
  customerUserId: number | null;
  adminUserId: number | null;
  activeRole: UserRole;
}

export interface CustomerSummary extends PublicUser {
  totalBookings: number;
  totalSpent: number;
}

const DB_STORAGE_KEY = 'resonance_studio_db_v1';
const SESSION_STORAGE_KEY = 'resonance_studio_sessions_v1';

// Pure-JS SHA-256 hash so password hashing works synchronously in any browser/Vercel context
function sha256Hex(message: string): string {
  const utf8 = unescape(encodeURIComponent(message));
  const words: number[] = [];
  for (let i = 0; i < utf8.length; i++) {
    words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
  }
  const bitLen = utf8.length * 8;
  words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
  words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];

  const W = new Array<number>(64);
  for (let i = 0; i < words.length; i += 16) {
    for (let t = 0; t < 16; t++) {
      W[t] = words[i + t] | 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 =
        ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^
        ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^
        (W[t - 15] >>> 3);
      const s1 =
        ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^
        ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^
        (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    H[0] = (H[0] + a) | 0;
    H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0;
    H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0;
    H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0;
    H[7] = (H[7] + h) | 0;
  }

  return H.map((val) => (val >>> 0).toString(16).padStart(8, '0')).join('');
}

function hashPassword(rawPassword: string): string {
  return sha256Hex(`resonance_salt_2026:${rawPassword}`);
}

function getDateIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createSeedDatabase(): LocalDatabase {
  const nowIso = new Date().toISOString();
  const today = getDateIso(0);
  const tomorrow = getDateIso(1);

  return {
    nextUserId: 3,
    nextStudioId: 5,
    nextBookingId: 4,
    users: [
      {
        id: 1,
        fullName: 'Administrator Studio',
        email: 'admin@studio.com',
        whatsapp: '6281234567890',
        role: 'admin',
        passwordHash: hashPassword('admin123'),
        createdAt: nowIso,
      },
      {
        id: 2,
        fullName: 'Rizky Pratama',
        email: 'rizky@band.id',
        whatsapp: '085711223344',
        role: 'pelanggan',
        passwordHash: hashPassword('band123'),
        createdAt: nowIso,
      },
    ],
    studios: [
      {
        id: 1,
        name: 'Studio A — Grand Recording',
        category: 'Recording & Full Band',
        pricePerHour: 150000,
        capacity: 'Maks. 8 Musisi',
        description:
          'Ruang rekaman dan latihan flagship dengan diffuser kayu oak akustik, isolasi suara ganda, dan ampli tabung kelas studio.',
        facilities: [
          'Drum Set DW Performance',
          'Marshall JCM800 + Vox AC30',
          'Ampeg SVT Bass Rig',
          '3x Mic Kondensor & Booth Vokal',
          'AC Central & Lounge',
        ],
        imageUrl: '/src/assets/images/studio_a_premium_1796444354019.jpg',
        isActive: true,
        createdAt: nowIso,
      },
      {
        id: 2,
        name: 'Studio B — Band Rehearsal',
        category: 'Latihan Band',
        pricePerHour: 130000,
        capacity: 'Maks. 6 Musisi',
        description:
          'Ruang latihan band dengan tata akustik presisi, panggung drum rendah, serta sistem monitor lantai yang jernih tanpa feedback.',
        facilities: [
          'Drum Set Gretsch Catalina',
          'Twin Guitar Stack (Marshall & Orange)',
          'Ampeg Bass Cabinet',
          'Mixer Digital 16-Channel',
          '3x Mic Vokal Shure SM58',
        ],
        imageUrl: '/src/assets/images/studio_b_rehearsal_1796444352928.jpg',
        isActive: true,
        createdAt: nowIso,
      },
      {
        id: 3,
        name: 'Studio C — Vocal & Mixing',
        category: 'Vokal & Podcast',
        pricePerHour: 95000,
        capacity: 'Maks. 3 Orang',
        description:
          'Booth vokal dan mixing intim dengan panel kayu walnut akustik, cocok untuk take vokal solo, voice-over, hingga produksi podcast.',
        facilities: [
          'Mic Kondensor Large-Diaphragm',
          'Preamp & Interface Universal Audio',
          'Headphone Monitoring Tertutup',
          'Pop Filter & Stand Boom',
          'Meja Mixing Akustik',
        ],
        imageUrl: '/src/assets/images/studio_c_vocal_1796444354499.jpg',
        isActive: true,
        createdAt: nowIso,
      },
      {
        id: 4,
        name: 'Studio D — Mastering Lab',
        category: 'Produksi & Mastering',
        pricePerHour: 175000,
        capacity: 'Maks. 4 Produser',
        description:
          'Suite produksi elektronik dan mastering dengan analog compressor rack, dual reference monitors, dan workstation synthesizer.',
        facilities: [
          'Dual Studio Reference Monitors',
          'Analog Mastering Rack & Compressor',
          'Synthesizer & MIDI Controller',
          'Acoustic Bass Trap Full-Room',
          'DAW Pro Tools & Logic Ready',
        ],
        imageUrl: '/src/assets/images/studio_d_production_1796444354677.jpg',
        isActive: true,
        createdAt: nowIso,
      },
    ],
    bookings: [
      {
        id: 1,
        invoiceCode: `INV-RS-${today.replace(/-/g, '')}-1001`,
        userId: 2,
        studioId: 1,
        bookingDate: today,
        timeSlots: ['14:00-15:00', '15:00-16:00'],
        totalHours: 2,
        totalPrice: 300000,
        notes: 'Latihan persiapan showcase akhir pekan',
        status: 'Dikonfirmasi',
        createdAt: nowIso,
      },
      {
        id: 2,
        invoiceCode: `INV-RS-${today.replace(/-/g, '')}-1002`,
        userId: 2,
        studioId: 2,
        bookingDate: today,
        timeSlots: ['19:00-20:00', '20:00-21:00'],
        totalHours: 2,
        totalPrice: 260000,
        notes: 'Sesi jamming 5 personil',
        status: 'Pending',
        createdAt: nowIso,
      },
      {
        id: 3,
        invoiceCode: `INV-RS-${tomorrow.replace(/-/g, '')}-1003`,
        userId: 2,
        studioId: 3,
        bookingDate: tomorrow,
        timeSlots: ['10:00-11:00', '11:00-12:00'],
        totalHours: 2,
        totalPrice: 190000,
        notes: 'Take vokal single baru',
        status: 'Lunas',
        createdAt: nowIso,
      },
    ],
  };
}

function readDb(): LocalDatabase {
  try {
    const raw = window.localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.studios) &&
        Array.isArray(parsed.bookings)
      ) {
        return parsed;
      }
    }
  } catch {
    // Re-seed if localStorage is empty or corrupted
  }
  const seed = createSeedDatabase();
  writeDb(seed);
  return seed;
}

function writeDb(db: LocalDatabase): void {
  window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    whatsapp: user.whatsapp,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function sanitizeImageUrl(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return '/src/assets/images/studio_a_premium_1796444354019.jpg';
}

function enrichBookings(db: LocalDatabase): BookingWithDetails[] {
  const userMap = new Map(db.users.map((u) => [u.id, u]));
  const studioMap = new Map(db.studios.map((s) => [s.id, s]));

  return db.bookings
    .map((booking) => {
      const studio = studioMap.get(booking.studioId);
      const user = userMap.get(booking.userId);
      return {
        ...booking,
        studioName: studio?.name ?? 'Studio Dihapus',
        studioCategory: studio?.category ?? '-',
        studioImageUrl:
          studio?.imageUrl ?? '/src/assets/images/studio_a_premium_1796444354019.jpg',
        studioPricePerHour: studio?.pricePerHour ?? 0,
        customerName: user?.fullName ?? 'Pengguna',
        customerEmail: user?.email ?? '-',
        customerWhatsapp: user?.whatsapp ?? '-',
      };
    })
    .sort((a, b) => b.id - a.id);
}

// ============================================================================
// SESSION PERSISTENCE (localStorage)
// ============================================================================

export function loadSavedSessions(): {
  customerUser: PublicUser | null;
  adminUser: PublicUser | null;
  activeRole: UserRole;
} {
  const db = readDb();
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return { customerUser: null, adminUser: null, activeRole: 'pelanggan' };
    }
    const saved = JSON.parse(raw) as SavedSessionIds;
    const customer = saved.customerUserId
      ? db.users.find((u) => u.id === saved.customerUserId && u.role === 'pelanggan')
      : undefined;
    const admin = saved.adminUserId
      ? db.users.find((u) => u.id === saved.adminUserId && u.role === 'admin')
      : undefined;

    return {
      customerUser: customer ? toPublicUser(customer) : null,
      adminUser: admin ? toPublicUser(admin) : null,
      activeRole: saved.activeRole === 'admin' ? 'admin' : 'pelanggan',
    };
  } catch {
    return { customerUser: null, adminUser: null, activeRole: 'pelanggan' };
  }
}

export function saveSessionState(
  customerUserId: number | null,
  adminUserId: number | null,
  activeRole: UserRole
): void {
  const payload: SavedSessionIds = {
    customerUserId,
    adminUserId,
    activeRole,
  };
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
}

// ============================================================================
// AUTHENTICATION (REGISTER & LOGIN)
// ============================================================================

export function registerCustomer(input: {
  fullName: string;
  email: string;
  whatsapp: string;
  password: string;
}): { ok: true; user: PublicUser } | { ok: false; error: string } {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const whatsapp = input.whatsapp.trim().replace(/[^\d+]/g, '');
  const password = input.password;

  if (fullName.length < 2) {
    return { ok: false, error: 'Nama lengkap wajib diisi minimal 2 karakter.' };
  }
  if (email.length < 3 || !email.includes('@')) {
    return { ok: false, error: 'Format email tidak valid.' };
  }
  if (whatsapp.replace(/\D/g, '').length < 9) {
    return { ok: false, error: 'Nomor WhatsApp tidak valid (minimal 9 digit).' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password minimal harus 6 karakter.' };
  }

  const db = readDb();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return {
      ok: false,
      error: 'Email sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.',
    };
  }

  const newUser: StoredUser = {
    id: db.nextUserId++,
    fullName,
    email,
    whatsapp,
    role: 'pelanggan',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  writeDb(db);

  return { ok: true, user: toPublicUser(newUser) };
}

export function loginWithRole(input: {
  email: string;
  password: string;
  expectedRole?: UserRole;
}): { ok: true; user: PublicUser } | { ok: false; error: string } {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !password) {
    return { ok: false, error: 'Email dan password wajib diisi.' };
  }

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);

  if (!user) {
    return { ok: false, error: 'Email atau password salah.' };
  }

  if (input.expectedRole && user.role !== input.expectedRole) {
    return {
      ok: false,
      error:
        input.expectedRole === 'admin'
          ? 'Akun ini terdaftar sebagai Pelanggan. Gunakan pilihan Masuk sebagai Pelanggan.'
          : 'Akun ini adalah akun Pengelola (Admin). Gunakan pilihan Masuk sebagai Admin.',
    };
  }

  if (user.passwordHash !== hashPassword(password)) {
    return { ok: false, error: 'Email atau password salah.' };
  }

  return { ok: true, user: toPublicUser(user) };
}

// ============================================================================
// STUDIOS & AVAILABILITY
// ============================================================================

export function getPublicStudios(): Studio[] {
  const db = readDb();
  return db.studios.filter((s) => s.isActive);
}

export function getStudioBookedSlots(studioId: number, date: string): string[] {
  const db = readDb();
  const booked = new Set<string>();
  for (const booking of db.bookings) {
    if (
      booking.studioId === studioId &&
      booking.bookingDate === date &&
      booking.status !== 'Dibatalkan'
    ) {
      for (const slot of booking.timeSlots) {
        booked.add(slot);
      }
    }
  }
  return Array.from(booked);
}

// ============================================================================
// CUSTOMER BOOKINGS & HISTORY
// ============================================================================

export function createLocalBooking(input: {
  userId: number;
  studioId: number;
  bookingDate: string;
  timeSlots: string[];
  notes: string;
}): { ok: true; booking: BookingWithDetails } | { ok: false; error: string } {
  const db = readDb();
  const user = db.users.find((u) => u.id === input.userId);
  if (!user) {
    return { ok: false, error: 'Sesi pengguna tidak ditemukan. Silakan masuk ulang.' };
  }

  const studio = db.studios.find((s) => s.id === input.studioId && s.isActive);
  if (!studio) {
    return { ok: false, error: 'Studio tidak ditemukan atau sedang nonaktif.' };
  }

  const today = getDateIso(0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.bookingDate) || input.bookingDate < today) {
    return { ok: false, error: 'Tanggal booking tidak valid atau sudah lewat.' };
  }

  const uniqueSlots = Array.from(new Set(input.timeSlots)).sort();
  if (uniqueSlots.length === 0) {
    return { ok: false, error: 'Pilih minimal 1 slot jam latihan.' };
  }

  const invalidSlot = uniqueSlots.find((s) => !OPERATIONAL_SLOTS.includes(s));
  if (invalidSlot) {
    return { ok: false, error: `Slot jam "${invalidSlot}" tidak tersedia.` };
  }

  const occupied = new Set(getStudioBookedSlots(studio.id, input.bookingDate));
  const conflicting = uniqueSlots.filter((s) => occupied.has(s));
  if (conflicting.length > 0) {
    return {
      ok: false,
      error: `Slot jam ${conflicting.join(', ')} sudah dibooking. Silakan pilih slot lain.`,
    };
  }

  const bookingId = db.nextBookingId++;
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const invoiceCode = `INV-RS-${input.bookingDate.replace(/-/g, '')}-${bookingId}${randomSuffix}`;
  const totalHours = uniqueSlots.length;
  const totalPrice = studio.pricePerHour * totalHours;

  const newBooking: Booking = {
    id: bookingId,
    invoiceCode,
    userId: user.id,
    studioId: studio.id,
    bookingDate: input.bookingDate,
    timeSlots: uniqueSlots,
    totalHours,
    totalPrice,
    notes: input.notes.trim().slice(0, 250),
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };

  db.bookings.push(newBooking);
  writeDb(db);

  return {
    ok: true,
    booking: {
      ...newBooking,
      studioName: studio.name,
      studioCategory: studio.category,
      studioImageUrl: studio.imageUrl,
      studioPricePerHour: studio.pricePerHour,
      customerName: user.fullName,
      customerEmail: user.email,
      customerWhatsapp: user.whatsapp,
    },
  };
}

export function getBookingsForCustomer(userId: number): BookingWithDetails[] {
  const db = readDb();
  return enrichBookings(db).filter((b) => b.userId === userId);
}

export function cancelCustomerBooking(
  bookingId: number,
  userId: number
): { ok: true; booking: BookingWithDetails } | { ok: false; error: string } {
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking tidak ditemukan.' };
  }
  if (booking.userId !== userId) {
    return { ok: false, error: 'Anda tidak memiliki akses ke booking ini.' };
  }
  if (booking.status !== 'Pending') {
    return {
      ok: false,
      error: 'Hanya booking berstatus Pending yang dapat dibatalkan oleh pelanggan.',
    };
  }

  booking.status = 'Dibatalkan';
  writeDb(db);

  const detailed = enrichBookings(db).find((b) => b.id === bookingId);
  if (!detailed) {
    return { ok: false, error: 'Gagal memuat ulang data booking.' };
  }
  return { ok: true, booking: detailed };
}

// ============================================================================
// ADMIN OPERATIONS
// ============================================================================

export function getAllBookingsAdmin(): BookingWithDetails[] {
  const db = readDb();
  return enrichBookings(db);
}

export function updateBookingStatusAdmin(
  bookingId: number,
  newStatus: BookingStatus
): { ok: true; booking: BookingWithDetails } | { ok: false; error: string } {
  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Data booking tidak ditemukan.' };
  }

  // Prevent slot conflict when reactivating a cancelled booking
  if (booking.status === 'Dibatalkan' && newStatus !== 'Dibatalkan') {
    const occupied = new Set<string>();
    for (const other of db.bookings) {
      if (
        other.id !== booking.id &&
        other.studioId === booking.studioId &&
        other.bookingDate === booking.bookingDate &&
        other.status !== 'Dibatalkan'
      ) {
        for (const s of other.timeSlots) occupied.add(s);
      }
    }
    const collision = booking.timeSlots.find((s) => occupied.has(s));
    if (collision) {
      return {
        ok: false,
        error: `Slot jam ${collision} sudah terisi pelanggan lain sehingga tidak bisa diaktifkan kembali.`,
      };
    }
  }

  booking.status = newStatus;
  writeDb(db);

  const detailed = enrichBookings(db).find((b) => b.id === bookingId);
  if (!detailed) {
    return { ok: false, error: 'Gagal memperbarui status booking.' };
  }
  return { ok: true, booking: detailed };
}

export function getAllStudiosAdmin(): Studio[] {
  const db = readDb();
  return db.studios;
}

export function createStudioAdmin(input: {
  name: string;
  category: string;
  pricePerHour: number;
  capacity: string;
  description: string;
  facilities: string[];
  imageUrl: string;
  isActive: boolean;
}): { ok: true; studio: Studio } | { ok: false; error: string } {
  const name = input.name.trim();
  const category = input.category.trim();
  const capacity = input.capacity.trim();
  const description = input.description.trim();

  if (name.length < 2 || category.length < 2 || capacity.length < 2 || description.length < 5) {
    return { ok: false, error: 'Lengkapi seluruh data studio dengan benar.' };
  }
  if (!Number.isFinite(input.pricePerHour) || input.pricePerHour < 10000) {
    return { ok: false, error: 'Harga sewa per jam minimal Rp 10.000.' };
  }

  const db = readDb();
  const newStudio: Studio = {
    id: db.nextStudioId++,
    name,
    category,
    pricePerHour: Math.round(input.pricePerHour),
    capacity,
    description,
    facilities:
      input.facilities.length > 0 ? input.facilities : ['Sistem Sound & Akustik Standar'],
    imageUrl: sanitizeImageUrl(input.imageUrl),
    isActive: Boolean(input.isActive),
    createdAt: new Date().toISOString(),
  };

  db.studios.push(newStudio);
  writeDb(db);
  return { ok: true, studio: newStudio };
}

export function updateStudioAdmin(
  id: number,
  input: {
    name: string;
    category: string;
    pricePerHour: number;
    capacity: string;
    description: string;
    facilities: string[];
    imageUrl: string;
    isActive: boolean;
  }
): { ok: true; studio: Studio } | { ok: false; error: string } {
  const name = input.name.trim();
  const category = input.category.trim();
  const capacity = input.capacity.trim();
  const description = input.description.trim();

  if (name.length < 2 || category.length < 2 || capacity.length < 2 || description.length < 5) {
    return { ok: false, error: 'Lengkapi seluruh data studio dengan benar.' };
  }
  if (!Number.isFinite(input.pricePerHour) || input.pricePerHour < 10000) {
    return { ok: false, error: 'Harga sewa per jam minimal Rp 10.000.' };
  }

  const db = readDb();
  const studio = db.studios.find((s) => s.id === id);
  if (!studio) {
    return { ok: false, error: 'Studio tidak ditemukan.' };
  }

  studio.name = name;
  studio.category = category;
  studio.pricePerHour = Math.round(input.pricePerHour);
  studio.capacity = capacity;
  studio.description = description;
  studio.facilities =
    input.facilities.length > 0 ? input.facilities : ['Sistem Sound & Akustik Standar'];
  studio.imageUrl = sanitizeImageUrl(input.imageUrl);
  studio.isActive = Boolean(input.isActive);

  writeDb(db);
  return { ok: true, studio };
}

export function deleteStudioAdmin(
  id: number
): { ok: true } | { ok: false; error: string } {
  const db = readDb();
  const idx = db.studios.findIndex((s) => s.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Studio tidak ditemukan.' };
  }

  const hasActiveBookings = db.bookings.some(
    (b) => b.studioId === id && b.status !== 'Dibatalkan'
  );
  if (hasActiveBookings) {
    return {
      ok: false,
      error:
        'Studio masih memiliki booking aktif. Nonaktifkan status studio sebagai alternatif agar riwayat transaksi tetap aman.',
    };
  }

  db.studios.splice(idx, 1);
  writeDb(db);
  return { ok: true };
}

export function getAllCustomersAdmin(): CustomerSummary[] {
  const db = readDb();
  return db.users
    .filter((u) => u.role === 'pelanggan')
    .map((u) => {
      const userBookings = db.bookings.filter((b) => b.userId === u.id);
      const totalSpent = userBookings
        .filter((b) => b.status === 'Dikonfirmasi' || b.status === 'Lunas')
        .reduce((sum, b) => sum + b.totalPrice, 0);
      return {
        ...toPublicUser(u),
        totalBookings: userBookings.length,
        totalSpent,
      };
    })
    .sort((a, b) => b.id - a.id);
}
