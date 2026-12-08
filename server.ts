import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  createSessionToken,
  extractBearerToken,
  requireAdmin,
  requireAuth,
  revokeSessionToken,
  verifySessionToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  isValidBookingStatus,
  readDatabase,
  sanitizeImageUrl,
  toPublicUser,
  withDatabaseWrite,
} from './server/db.ts';
import { OPERATIONAL_SLOTS, type BookingWithDetails } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const ADMIN_EMAIL = 'admin@studio.com';

function isValidDateString(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getConfiguredAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function enrichBookings(db = readDatabase()): BookingWithDetails[] {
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public health & app config
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({
      whatsappNumber: (process.env.ADMIN_WHATSAPP_NUMBER || '6281234567890').replace(/\D/g, ''),
      operationalSlots: OPERATIONAL_SLOTS,
    });
  });

  // Check whether initial admin account needs one-time password setup
  app.get('/api/auth/admin-status', (_req: Request, res: Response) => {
    const db = readDatabase();
    const adminUser = db.users.find((u) => u.email.toLowerCase() === ADMIN_EMAIL);
    const envPassword = getConfiguredAdminPassword();
    const needsAdminSetup = !envPassword && (!adminUser || !adminUser.passwordHash);
    res.json({
      needsAdminSetup,
      adminEmail: ADMIN_EMAIL,
    });
  });

  // One-time atomic first-run admin password claim (locks once claimed or if ADMIN_PASSWORD env is set)
  app.post('/api/auth/setup-admin', async (req: Request, res: Response) => {
    const envPassword = getConfiguredAdminPassword();
    if (envPassword) {
      res.status(409).json({
        error: 'Password admin sudah dikonfigurasi melalui environment server.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6) {
      res.status(400).json({ error: 'Password admin minimal harus 6 karakter.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const adminPublic = await withDatabaseWrite((db) => {
        let adminUser = db.users.find((u) => u.email.toLowerCase() === ADMIN_EMAIL);
        if (adminUser && adminUser.passwordHash) {
          throw new Error('ALREADY_CLAIMED');
        }
        if (!adminUser) {
          adminUser = {
            id: db.nextUserId++,
            fullName: 'Administrator Studio',
            email: ADMIN_EMAIL,
            whatsapp: '6281234567890',
            role: 'admin',
            passwordHash,
            createdAt: new Date().toISOString(),
          };
          db.users.push(adminUser);
        } else {
          adminUser.passwordHash = passwordHash;
        }
        return toPublicUser(adminUser);
      });

      const token = createSessionToken(adminPublic);
      res.status(201).json({ token, user: adminPublic });
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
        res.status(409).json({
          error: 'Akun admin sudah diklaim. Silakan masuk menggunakan form login.',
        });
        return;
      }
      res.status(500).json({ error: 'Gagal menyimpan konfigurasi admin.' });
    }
  });

  // Register Pelanggan
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const whatsappRaw =
      typeof req.body?.whatsapp === 'string' ? req.body.whatsapp.trim() : '';
    const whatsapp = whatsappRaw.replace(/[^\d+]/g, '');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi minimal 2 karakter.' });
      return;
    }
    if (email.length < 3 || !email.includes('@')) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (whatsapp.replace(/\D/g, '').length < 9) {
      res.status(400).json({ error: 'Nomor WhatsApp tidak valid (minimal 9 digit).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password minimal harus 6 karakter.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const createdUser = await withDatabaseWrite((db) => {
        const exists = db.users.some((u) => u.email.toLowerCase() === email);
        if (exists) {
          throw new Error('EMAIL_EXISTS');
        }
        const newUser = {
          id: db.nextUserId++,
          fullName,
          email,
          whatsapp,
          role: 'pelanggan' as const,
          passwordHash,
          createdAt: new Date().toISOString(),
        };
        db.users.push(newUser);
        return toPublicUser(newUser);
      });

      const token = createSessionToken(createdUser);
      res.status(201).json({ token, user: createdUser });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        res.status(409).json({ error: 'Email sudah terdaftar. Silakan gunakan email lain atau login.' });
        return;
      }
      res.status(500).json({ error: 'Terjadi kesalahan saat mendaftarkan akun.' });
    }
  });

  // Login endpoint supporting dual-role selection (Pelanggan & Admin)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const expectedRole =
      req.body?.expectedRole === 'pelanggan' || req.body?.expectedRole === 'admin'
        ? req.body.expectedRole
        : null;

    if (!email || !password) {
      res.status(400).json({ error: 'Email dan password wajib diisi.' });
      return;
    }

    const db = readDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({
        error:
          expectedRole === 'admin'
            ? 'Akun ini terdaftar sebagai Pelanggan. Gunakan pilihan Masuk sebagai Pelanggan.'
            : 'Akun ini adalah akun Pengelola (Admin). Gunakan pilihan Masuk sebagai Admin.',
      });
      return;
    }

    let valid = false;
    if (user.role === 'admin') {
      const envPassword = getConfiguredAdminPassword();
      if (envPassword) {
        valid = timingSafeCompare(password, envPassword);
      } else if (user.passwordHash) {
        valid = await bcrypt.compare(password, user.passwordHash);
      } else {
        res.status(403).json({
          error: 'Akun admin belum diaktifkan. Silakan selesaikan setup password admin pertama kali.',
          needsAdminSetup: true,
        });
        return;
      }
    } else {
      if (!user.passwordHash) {
        res.status(401).json({ error: 'Email atau password salah.' });
        return;
      }
      valid = await bcrypt.compare(password, user.passwordHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Email atau password salah.' });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = createSessionToken(publicUser);
    res.json({ token, user: publicUser });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const payload = verifySessionToken(token);
      if (payload?.jti) {
        revokeSessionToken(payload.jti);
      }
    }
    res.json({ ok: true });
  });

  // Public studio catalog (only active studios)
  app.get('/api/studios', (_req: Request, res: Response) => {
    const db = readDatabase();
    res.json({
      studios: db.studios.filter((s) => s.isActive),
    });
  });

  // Check studio availability for a given date (anti-double-booking)
  app.get('/api/studios/:id/availability', (req: Request, res: Response) => {
    const studioId = Number(req.params.id);
    const date = typeof req.query.date === 'string' ? req.query.date : getTodayDateString();

    if (!Number.isInteger(studioId) || studioId <= 0) {
      res.status(400).json({ error: 'ID studio tidak valid.' });
      return;
    }
    if (!isValidDateString(date)) {
      res.status(400).json({ error: 'Format tanggal harus YYYY-MM-DD.' });
      return;
    }

    const db = readDatabase();
    const studio = db.studios.find((s) => s.id === studioId && s.isActive);
    if (!studio) {
      res.status(404).json({ error: 'Studio tidak ditemukan.' });
      return;
    }

    const bookedSlots = new Set<string>();
    for (const booking of db.bookings) {
      if (
        booking.studioId === studioId &&
        booking.bookingDate === date &&
        booking.status !== 'Dibatalkan'
      ) {
        for (const slot of booking.timeSlots) {
          bookedSlots.add(slot);
        }
      }
    }

    res.json({
      studioId,
      date,
      operationalSlots: OPERATIONAL_SLOTS,
      bookedSlots: Array.from(bookedSlots),
    });
  });

  // Create booking (Authenticated Pelanggan or Admin)
  app.post('/api/bookings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const studioId = Number(req.body?.studioId);
    const bookingDate =
      typeof req.body?.bookingDate === 'string' ? req.body.bookingDate.trim() : '';
    const rawSlots: unknown[] = Array.isArray(req.body?.timeSlots)
      ? (req.body.timeSlots as unknown[])
      : [];
    const notes =
      typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 250) : '';

    if (!Number.isInteger(studioId) || studioId <= 0) {
      res.status(400).json({ error: 'Pilih studio yang valid terlebih dahulu.' });
      return;
    }
    if (!isValidDateString(bookingDate)) {
      res.status(400).json({ error: 'Tanggal booking tidak valid.' });
      return;
    }
    if (bookingDate < getTodayDateString()) {
      res.status(400).json({ error: 'Tidak dapat melakukan booking pada tanggal yang sudah lewat.' });
      return;
    }

    const stringSlots: string[] = rawSlots.filter(
      (s: unknown): s is string => typeof s === 'string'
    );
    const uniqueSlots: string[] = Array.from(new Set(stringSlots)).sort();

    if (uniqueSlots.length === 0) {
      res.status(400).json({ error: 'Pilih minimal 1 slot jam latihan.' });
      return;
    }

    const invalidSlot = uniqueSlots.find((s) => !OPERATIONAL_SLOTS.includes(s));
    if (invalidSlot) {
      res.status(400).json({ error: `Slot jam "${invalidSlot}" tidak tersedia dalam jam operasional.` });
      return;
    }

    try {
      const created = await withDatabaseWrite((db) => {
        const studio = db.studios.find((s) => s.id === studioId && s.isActive);
        if (!studio) {
          throw new Error('STUDIO_NOT_FOUND');
        }

        const occupied = new Set<string>();
        for (const existing of db.bookings) {
          if (
            existing.studioId === studioId &&
            existing.bookingDate === bookingDate &&
            existing.status !== 'Dibatalkan'
          ) {
            for (const slot of existing.timeSlots) {
              occupied.add(slot);
            }
          }
        }

        const conflicting = uniqueSlots.filter((s) => occupied.has(s));
        if (conflicting.length > 0) {
          throw new Error(`SLOT_CONFLICT:${conflicting.join(', ')}`);
        }

        const totalHours = uniqueSlots.length;
        const totalPrice = studio.pricePerHour * totalHours;
        const bookingId = db.nextBookingId++;
        const randomSuffix = crypto.randomInt(1000, 9999);
        const invoiceCode = `INV-RS-${bookingDate.replace(/-/g, '')}-${bookingId}${randomSuffix}`;

        const newBooking = {
          id: bookingId,
          invoiceCode,
          userId: req.user!.id,
          studioId: studio.id,
          bookingDate,
          timeSlots: uniqueSlots,
          totalHours,
          totalPrice,
          notes,
          status: 'Pending' as const,
          createdAt: new Date().toISOString(),
        };

        db.bookings.push(newBooking);

        const detailed: BookingWithDetails = {
          ...newBooking,
          studioName: studio.name,
          studioCategory: studio.category,
          studioImageUrl: studio.imageUrl,
          studioPricePerHour: studio.pricePerHour,
          customerName: req.user!.fullName,
          customerEmail: req.user!.email,
          customerWhatsapp: req.user!.whatsapp,
        };

        return detailed;
      });

      res.status(201).json({ booking: created });
    } catch (err) {
      if (err instanceof Error) {
        if (err.message === 'STUDIO_NOT_FOUND') {
          res.status(404).json({ error: 'Studio tidak ditemukan atau sedang nonaktif.' });
          return;
        }
        if (err.message.startsWith('SLOT_CONFLICT:')) {
          const slots = err.message.replace('SLOT_CONFLICT:', '');
          res.status(409).json({
            error: `Slot jam ${slots} baru saja dibooking pelanggan lain. Silakan pilih slot lain.`,
          });
          return;
        }
      }
      res.status(500).json({ error: 'Gagal memproses booking.' });
    }
  });

  // Customer's own booking history
  app.get('/api/bookings/my', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const bookings = enrichBookings().filter((b) => b.userId === req.user!.id);
    res.json({ bookings });
  });

  // View specific invoice (owner or admin)
  app.get('/api/bookings/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID booking tidak valid.' });
      return;
    }
    const booking = enrichBookings().find((b) => b.id === id);
    if (!booking) {
      res.status(404).json({ error: 'Data invoice tidak ditemukan.' });
      return;
    }
    if (booking.userId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke invoice ini.' });
      return;
    }
    res.json({ booking });
  });

  // Customer cancels their own Pending booking
  app.patch(
    '/api/bookings/:id/cancel',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID booking tidak valid.' });
        return;
      }

      try {
        await withDatabaseWrite((db) => {
          const booking = db.bookings.find((b) => b.id === id);
          if (!booking) {
            throw new Error('NOT_FOUND');
          }
          if (booking.userId !== req.user!.id && req.user!.role !== 'admin') {
            throw new Error('FORBIDDEN');
          }
          if (booking.status !== 'Pending') {
            throw new Error('INVALID_STATUS');
          }
          booking.status = 'Dibatalkan';
        });
        const updated = enrichBookings().find((b) => b.id === id);
        res.json({ booking: updated });
      } catch (err) {
        if (err instanceof Error) {
          if (err.message === 'NOT_FOUND') {
            res.status(404).json({ error: 'Booking tidak ditemukan.' });
            return;
          }
          if (err.message === 'FORBIDDEN') {
            res.status(403).json({ error: 'Akses ditolak.' });
            return;
          }
          if (err.message === 'INVALID_STATUS') {
            res.status(400).json({
              error: 'Hanya booking berstatus Pending yang dapat dibatalkan oleh pelanggan.',
            });
            return;
          }
        }
        res.status(500).json({ error: 'Gagal membatalkan booking.' });
      }
    }
  );

  // ============================================================================
  // ADMIN-ONLY ROUTES (Protected by requireAuth + requireAdmin)
  // ============================================================================

  app.get(
    '/api/admin/bookings',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const bookings = enrichBookings();
      res.json({ bookings });
    }
  );

  app.patch(
    '/api/admin/bookings/:id/status',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      const status = typeof req.body?.status === 'string' ? req.body.status : '';

      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID booking tidak valid.' });
        return;
      }
      if (!isValidBookingStatus(status)) {
        res.status(400).json({ error: 'Status booking tidak valid.' });
        return;
      }

      try {
        await withDatabaseWrite((db) => {
          const booking = db.bookings.find((b) => b.id === id);
          if (!booking) {
            throw new Error('NOT_FOUND');
          }
          // If reactivating a cancelled booking, verify no slot collision occurred in the meantime
          if (booking.status === 'Dibatalkan' && status !== 'Dibatalkan') {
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
              throw new Error(`SLOT_TAKEN:${collision}`);
            }
          }
          booking.status = status;
        });

        const updated = enrichBookings().find((b) => b.id === id);
        res.json({ booking: updated });
      } catch (err) {
        if (err instanceof Error) {
          if (err.message === 'NOT_FOUND') {
            res.status(404).json({ error: 'Data booking tidak ditemukan.' });
            return;
          }
          if (err.message.startsWith('SLOT_TAKEN:')) {
            res.status(409).json({
              error: 'Slot jam sudah diambil pelanggan lain sehingga tidak bisa diaktifkan kembali.',
            });
            return;
          }
        }
        res.status(500).json({ error: 'Gagal memperbarui status booking.' });
      }
    }
  );

  app.get(
    '/api/admin/studios',
    requireAuth,
    requireAdmin,
    (_req: AuthenticatedRequest, res: Response) => {
      const db = readDatabase();
      res.json({ studios: db.studios });
    }
  );

  app.post(
    '/api/admin/studios',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
      const pricePerHour = Number(req.body?.pricePerHour);
      const capacity = typeof req.body?.capacity === 'string' ? req.body.capacity.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const facilitiesRaw: unknown[] = Array.isArray(req.body?.facilities)
        ? (req.body.facilities as unknown[])
        : [];
      const facilities: string[] = facilitiesRaw
        .filter((f: unknown): f is string => typeof f === 'string')
        .map((f: string) => f.trim())
        .filter(Boolean);
      const imageUrl = sanitizeImageUrl(
        typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : ''
      );
      const isActive = req.body?.isActive !== false;

      if (name.length < 2 || category.length < 2 || capacity.length < 2 || description.length < 5) {
        res.status(400).json({ error: 'Lengkapi seluruh data studio dengan benar.' });
        return;
      }
      if (!Number.isFinite(pricePerHour) || pricePerHour < 10000) {
        res.status(400).json({ error: 'Harga sewa per jam minimal Rp 10.000.' });
        return;
      }

      const studio = await withDatabaseWrite((db) => {
        const newStudio = {
          id: db.nextStudioId++,
          name,
          category,
          pricePerHour: Math.round(pricePerHour),
          capacity,
          description,
          facilities: facilities.length > 0 ? facilities : ['Sistem Sound & Akustik Standar'],
          imageUrl,
          isActive,
          createdAt: new Date().toISOString(),
        };
        db.studios.push(newStudio);
        return newStudio;
      });

      res.status(201).json({ studio });
    }
  );

  app.put(
    '/api/admin/studios/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID studio tidak valid.' });
        return;
      }

      const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
      const pricePerHour = Number(req.body?.pricePerHour);
      const capacity = typeof req.body?.capacity === 'string' ? req.body.capacity.trim() : '';
      const description =
        typeof req.body?.description === 'string' ? req.body.description.trim() : '';
      const facilitiesRaw: unknown[] = Array.isArray(req.body?.facilities)
        ? (req.body.facilities as unknown[])
        : [];
      const facilities: string[] = facilitiesRaw
        .filter((f: unknown): f is string => typeof f === 'string')
        .map((f: string) => f.trim())
        .filter(Boolean);
      const imageUrl = sanitizeImageUrl(
        typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : ''
      );
      const isActive = Boolean(req.body?.isActive);

      if (name.length < 2 || category.length < 2 || capacity.length < 2 || description.length < 5) {
        res.status(400).json({ error: 'Lengkapi seluruh data studio dengan benar.' });
        return;
      }
      if (!Number.isFinite(pricePerHour) || pricePerHour < 10000) {
        res.status(400).json({ error: 'Harga sewa per jam minimal Rp 10.000.' });
        return;
      }

      try {
        const updated = await withDatabaseWrite((db) => {
          const studio = db.studios.find((s) => s.id === id);
          if (!studio) {
            throw new Error('NOT_FOUND');
          }
          studio.name = name;
          studio.category = category;
          studio.pricePerHour = Math.round(pricePerHour);
          studio.capacity = capacity;
          studio.description = description;
          studio.facilities =
            facilities.length > 0 ? facilities : ['Sistem Sound & Akustik Standar'];
          studio.imageUrl = imageUrl;
          studio.isActive = isActive;
          return studio;
        });

        res.json({ studio: updated });
      } catch {
        res.status(404).json({ error: 'Studio tidak ditemukan.' });
      }
    }
  );

  app.delete(
    '/api/admin/studios/:id',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'ID studio tidak valid.' });
        return;
      }

      try {
        await withDatabaseWrite((db) => {
          const idx = db.studios.findIndex((s) => s.id === id);
          if (idx === -1) {
            throw new Error('NOT_FOUND');
          }
          const hasActiveBookings = db.bookings.some(
            (b) => b.studioId === id && b.status !== 'Dibatalkan'
          );
          if (hasActiveBookings) {
            throw new Error('HAS_BOOKINGS');
          }
          db.studios.splice(idx, 1);
        });
        res.json({ ok: true });
      } catch (err) {
        if (err instanceof Error) {
          if (err.message === 'NOT_FOUND') {
            res.status(404).json({ error: 'Studio tidak ditemukan.' });
            return;
          }
          if (err.message === 'HAS_BOOKINGS') {
            res.status(409).json({
              error:
                'Studio masih memiliki booking aktif. Nonaktifkan status studio sebagai alternatif agar riwayat transaksi tetap aman.',
            });
            return;
          }
        }
        res.status(500).json({ error: 'Gagal menghapus studio.' });
      }
    }
  );

  // Vite integration in development / static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Resonance Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
