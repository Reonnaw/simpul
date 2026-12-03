// Hitungan faktur yang dipakai bersama halaman admin, halaman pelanggan, dan aksi pembayaran.
export const PPN = 0.11;
export const METODE_BAYAR = ["Transfer Bank", "Virtual Account", "Tunai", "Giro"];

export const pajakDari = (dasar: number, tambahan: number) => Math.round((dasar + tambahan) * PPN);

export function statusBayar(total: number, terbayar: number) {
    if (terbayar >= total) return "Lunas";
    return terbayar > 0 ? "Sebagian" : "Belum Lunas";
}

// Faktur lama ditandai Lunas sebelum pembayaran dicatat per transaksi, jadi status tersimpan dianggap benar.
export function rincianBayar(f: { status_pembayaran: unknown; total: unknown; dibayar: unknown; jatuh_tempo: unknown }, hariIni: string) {
    const total = Number(f.total), lunas = f.status_pembayaran === "Lunas";
    const terbayar = lunas ? total : Math.min(Number(f.dibayar ?? 0), total);
    const lewat = !lunas && typeof f.jatuh_tempo === "string" && f.jatuh_tempo.slice(0, 10) < hariIni;
    const label = lunas ? "Lunas" : lewat ? "Terlambat" : f.status_pembayaran === "Terlambat" ? "Belum Lunas" : String(f.status_pembayaran);
    return { total, terbayar, sisa: total - terbayar, label };
}
