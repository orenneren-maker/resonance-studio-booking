-- ============================================================================
-- Skema Database MySQL: Aplikasi Booking Studio Musik (Resonance Studio)
-- Kompatibel dengan MySQL 8.0+ / MariaDB (XAMPP / Laragon)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS resonance_studio_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE resonance_studio_db;

-- Hapus tabel lama jika melakukan re-import bersih
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS booking_slots;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS studios;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. TABEL USERS (Pelanggan & Admin)
-- ============================================================================
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  whatsapp VARCHAR(25) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('pelanggan', 'admin') NOT NULL DEFAULT 'pelanggan',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ============================================================================
-- 2. TABEL STUDIOS (Ruang Studio Musik & Harga Sewa)
-- ============================================================================
CREATE TABLE studios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  price_per_hour INT UNSIGNED NOT NULL,
  capacity VARCHAR(60) NOT NULL,
  description TEXT NOT NULL,
  facilities JSON NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- 3. TABEL BOOKINGS (Transaksi Reservasi)
-- ============================================================================
CREATE TABLE bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_code VARCHAR(40) NOT NULL UNIQUE,
  user_id INT UNSIGNED NOT NULL,
  studio_id INT UNSIGNED NOT NULL,
  booking_date DATE NOT NULL,
  time_slots JSON NOT NULL,
  total_hours TINYINT UNSIGNED NOT NULL,
  total_price INT UNSIGNED NOT NULL,
  notes VARCHAR(255) DEFAULT NULL,
  status ENUM('Pending', 'Dikonfirmasi', 'Lunas', 'Dibatalkan') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_bookings_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_bookings_studio_date (studio_id, booking_date),
  INDEX idx_bookings_user (user_id),
  INDEX idx_bookings_status (status)
) ENGINE=InnoDB;

-- ============================================================================
-- 4. TABEL BOOKING_SLOTS (Kunci Slot Anti-Bentrok Level Database)
-- ============================================================================
CREATE TABLE booking_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL,
  studio_id INT UNSIGNED NOT NULL,
  booking_date DATE NOT NULL,
  slot_time VARCHAR(20) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_slots_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_slots_studio
    FOREIGN KEY (studio_id) REFERENCES studios(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uniq_active_slot (studio_id, booking_date, slot_time, is_active)
) ENGINE=InnoDB;

-- ============================================================================
-- DATA AWAL / SEED (Termasuk Akun Default Admin & Data Studio)
-- ============================================================================
-- Akun Admin Default untuk testing lokal MySQL/XAMPP:
--   Email    : admin@studio.com
--   Password : admin123 (hash bcrypt valid di bawah)
-- Akun Pelanggan Contoh:
--   Email    : rizky@band.id
--   Password : admin123 (hash bcrypt valid di bawah)

INSERT INTO users (id, full_name, email, whatsapp, password_hash, role) VALUES
(1, 'Administrator Studio', 'admin@studio.com', '6281234567890', '$2b$10$LPWrUCfWQ4aeDIsn/VQ4Duo9MrT31gRASKYnLPfjzX/FIE5wXxMsS', 'admin'),
(2, 'Rizky Pratama', 'rizky@band.id', '6285711223344', '$2b$10$LPWrUCfWQ4aeDIsn/VQ4Duo9MrT31gRASKYnLPfjzX/FIE5wXxMsS', 'pelanggan');

INSERT INTO studios (id, name, category, price_per_hour, capacity, description, facilities, image_url, is_active) VALUES
(
  1,
  'Studio A — Grand Recording',
  'Recording & Full Band',
  150000,
  'Maks. 8 Musisi',
  'Ruang rekaman dan latihan flagship dengan diffuser kayu oak akustik, isolasi suara ganda, dan ampli tabung kelas studio.',
  JSON_ARRAY('Drum Set DW Performance', 'Marshall JCM800 + Vox AC30', 'Ampeg SVT Bass Rig', '3x Mic Kondensor & Booth Vokal', 'AC Central & Lounge'),
  '/src/assets/images/studio_a_premium_1796444354019.jpg',
  1
),
(
  2,
  'Studio B — Band Rehearsal',
  'Latihan Band',
  130000,
  'Maks. 6 Musisi',
  'Ruang latihan band dengan tata akustik presisi, panggung drum rendah, serta sistem monitor lantai yang jernih tanpa feedback.',
  JSON_ARRAY('Drum Set Gretsch Catalina', 'Twin Guitar Stack (Marshall & Orange)', 'Ampeg Bass Cabinet', 'Mixer Digital 16-Channel', '3x Mic Vokal Shure SM58'),
  '/src/assets/images/studio_b_rehearsal_1796444352928.jpg',
  1
),
(
  3,
  'Studio C — Vocal & Mixing',
  'Vokal & Podcast',
  95000,
  'Maks. 3 Orang',
  'Booth vokal dan mixing intim dengan panel kayu walnut akustik, cocok untuk take vokal solo, voice-over, hingga produksi podcast.',
  JSON_ARRAY('Mic Kondensor Large-Diaphragm', 'Preamp & Interface Universal Audio', 'Headphone Monitoring Tertutup', 'Pop Filter & Stand Boom', 'Meja Mixing Akustik'),
  '/src/assets/images/studio_c_vocal_1796444354499.jpg',
  1
),
(
  4,
  'Studio D — Mastering Lab',
  'Produksi & Mastering',
  175000,
  'Maks. 4 Produser',
  'Suite produksi elektronik dan mastering dengan analog compressor rack, dual reference monitors, dan workstation synthesizer.',
  JSON_ARRAY('Dual Studio Reference Monitors', 'Analog Mastering Rack & Compressor', 'Synthesizer & MIDI Controller', 'Acoustic Bass Trap Full-Room', 'DAW Pro Tools & Logic Ready'),
  '/src/assets/images/studio_d_production_1796444354677.jpg',
  1
);

-- Contoh Booking Awal (ubah tanggal sesuai tanggal saat ini bila perlu)
INSERT INTO bookings (id, invoice_code, user_id, studio_id, booking_date, time_slots, total_hours, total_price, notes, status) VALUES
(1, 'INV-RS-20261205-1001', 2, 1, CURDATE(), JSON_ARRAY('14:00-15:00', '15:00-16:00'), 2, 300000, 'Latihan persiapan showcase akhir pekan', 'Dikonfirmasi'),
(2, 'INV-RS-20261205-1002', 2, 2, CURDATE(), JSON_ARRAY('19:00-20:00', '20:00-21:00'), 2, 260000, 'Sesi jamming 5 personil', 'Pending');

INSERT INTO booking_slots (booking_id, studio_id, booking_date, slot_time, is_active) VALUES
(1, 1, CURDATE(), '14:00-15:00', 1),
(1, 1, CURDATE(), '15:00-16:00', 1),
(2, 2, CURDATE(), '19:00-20:00', 1),
(2, 2, CURDATE(), '20:00-21:00', 1);
