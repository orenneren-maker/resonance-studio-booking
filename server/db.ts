import fs from 'fs';
import path from 'path';
import type { Booking, BookingStatus, PublicUser, Studio, UserRole } from '../src/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string | null;
}

export interface StudioDatabase {
  nextUserId: number;
  nextStudioId: number;
  nextBookingId: number;
  users: StoredUser[];
  studios: Studio[];
  bookings: Booking[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'studio-store.json');

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getOffsetDateIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialDatabase(): StudioDatabase {
  const nowIso = new Date().toISOString();
  const today = getTodayIso();
  const tomorrow = getOffsetDateIso(1);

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
        // Password stays null until claimed via first-run setup or provided by process.env.ADMIN_PASSWORD
        passwordHash: null,
        createdAt: nowIso,
      },
      {
        id: 2,
        fullName: 'Rizky Pratama',
        email: 'rizky@band.id',
        whatsapp: '6285711223344',
        role: 'pelanggan',
        passwordHash: null,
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

function ensureStoreExists(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  }
}

export function readDatabase(): StudioDatabase {
  ensureStoreExists();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw) as StudioDatabase;
}

function writeDatabase(db: StudioDatabase): void {
  ensureStoreExists();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

let writeQueue: Promise<void> = Promise.resolve();

export function withDatabaseWrite<T>(fn: (db: StudioDatabase) => Promise<T> | T): Promise<T> {
  const run = writeQueue.then(async () => {
    const db = readDatabase();
    const result = await fn(db);
    writeDatabase(db);
    return result;
  });
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    whatsapp: user.whatsapp,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function sanitizeImageUrl(input: string): string {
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

export function isValidRole(role: string): role is UserRole {
  return role === 'pelanggan' || role === 'admin';
}

export function isValidBookingStatus(status: string): status is BookingStatus {
  return (
    status === 'Pending' ||
    status === 'Dikonfirmasi' ||
    status === 'Lunas' ||
    status === 'Dibatalkan'
  );
}
