import type { Peran } from "./auth/token";

export const LAYANAN = ["Reguler", "Express", "Khusus B3"];
export const PRIORITAS = ["Rendah", "Sedang", "Tinggi"];
export const STATUS = ["Menunggu Penjadwalan", "Dalam Perjalanan", "Transit", "Terkirim"];
export const KATEGORI = ["Elektronik", "Tekstil", "Furnitur", "Bahan Pangan", "Bahan Kimia"];
export const BAHAYA = ["Non-B3", "B3 Kelas 8"];
// status yang boleh dipilih pengemudi untuk kiriman di truknya
export const STATUS_PENGEMUDI = ["Dalam Perjalanan", "Transit", "Terkirim"];
export const JENIS_CUTI = ["Cuti Tahunan", "Cuti Sakit", "Cuti Penting"];
export const LABEL_PERAN: Record<Peran, string> = { perusahaan: "Admin perusahaan", pengemudi: "Pengemudi", pelanggan: "Pelanggan" };
