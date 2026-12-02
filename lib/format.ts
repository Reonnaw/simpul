// Waktu di database disimpan sebagai jam lokal WIB tanpa zona, jadi dibaca apa adanya (zona UTC agar tidak bergeser).
const fmtWaktu = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const fmtTanggal = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const keDate = (v: unknown) => new Date(String(v).slice(0, 19).replace(" ", "T") + (String(v).length > 10 ? "Z" : "T00:00:00Z"));

export const waktu = (v: unknown) => (v ? fmtWaktu.format(keDate(v)) : "–");
export const tanggal = (v: unknown) => (v ? fmtTanggal.format(keDate(v)) : "–");
export const rupiah = (v: unknown) => "Rp" + Math.round(Number(v ?? 0)).toLocaleString("id-ID");
export const angka = (v: unknown, digit = 0) => Number(v ?? 0).toLocaleString("id-ID", { maximumFractionDigits: digit });
export const teks = (v: unknown) => String(v ?? "");

// "sekarang" dalam WIB, format kolom DATETIME / DATE MySQL
export const sekarangWib = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19).replace("T", " ");
export const hariIniWib = () => sekarangWib().slice(0, 10);
