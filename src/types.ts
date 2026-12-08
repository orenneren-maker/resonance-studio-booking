export type UserRole = 'pelanggan' | 'admin';

export type BookingStatus = 'Pending' | 'Dikonfirmasi' | 'Lunas' | 'Dibatalkan';

export interface PublicUser {
  id: number;
  fullName: string;
  email: string;
  whatsapp: string;
  role: UserRole;
  createdAt: string;
}

export interface Studio {
  id: number;
  name: string;
  category: string;
  pricePerHour: number;
  capacity: string;
  description: string;
  facilities: string[];
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
}

export interface Booking {
  id: number;
  invoiceCode: string;
  userId: number;
  studioId: number;
  bookingDate: string; // YYYY-MM-DD
  timeSlots: string[];
  totalHours: number;
  totalPrice: number;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface BookingWithDetails extends Booking {
  studioName: string;
  studioCategory: string;
  studioImageUrl: string;
  studioPricePerHour: number;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
}

export const OPERATIONAL_SLOTS: readonly string[] = [
  '09:00-10:00',
  '10:00-11:00',
  '11:00-12:00',
  '12:00-13:00',
  '13:00-14:00',
  '14:00-15:00',
  '15:00-16:00',
  '16:00-17:00',
  '17:00-18:00',
  '18:00-19:00',
  '19:00-20:00',
  '20:00-21:00',
  '21:00-22:00',
] as const;

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Studio A — Grand Recording',
    url: '/src/assets/images/studio_a_premium_1796444354019.jpg',
  },
  {
    label: 'Studio B — Band Rehearsal',
    url: '/src/assets/images/studio_b_rehearsal_1796444352928.jpg',
  },
  {
    label: 'Studio C — Vocal & Mixing',
    url: '/src/assets/images/studio_c_vocal_1796444354499.jpg',
  },
  {
    label: 'Studio D — Mastering Lab',
    url: '/src/assets/images/studio_d_production_1796444354677.jpg',
  },
] as const;
