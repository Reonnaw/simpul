// Status: biru = di jalan, kuning = singgah, hijau = selesai/lunas, abu = menunggu, merah = terlambat.
const NADA: Record<string, [string, string]> = {
    "Menunggu Penjadwalan": ["bg-raised text-muted", "bg-muted"],
    "Dalam Perjalanan": ["bg-aksen-muda text-aksen-tua", "bg-aksen"],
    Transit: ["bg-warn/10 text-warn", "bg-warn"],
    Terkirim: ["bg-ok/10 text-ok", "bg-ok"],
    Selesai: ["bg-ok/10 text-ok", "bg-ok"],
    Lunas: ["bg-ok/10 text-ok", "bg-ok"],
    Berjalan: ["bg-aksen-muda text-aksen-tua", "bg-aksen"],
    Dijadwalkan: ["bg-raised text-muted", "bg-muted"],
    Terlambat: ["bg-bad/10 text-bad", "bg-bad"],
    "Belum Lunas": ["bg-warn/10 text-warn", "bg-warn"],
    Sebagian: ["bg-warn/10 text-warn", "bg-warn"],
    Dibatalkan: ["bg-bad/10 text-bad", "bg-bad"],
    Diajukan: ["bg-warn/10 text-warn", "bg-warn"],
    Disetujui: ["bg-ok/10 text-ok", "bg-ok"],
    Ditolak: ["bg-bad/10 text-bad", "bg-bad"],
    Menunggu: ["bg-warn/10 text-warn", "bg-warn"],
    Terverifikasi: ["bg-ok/10 text-ok", "bg-ok"],
    Aktif: ["bg-ok/10 text-ok", "bg-ok"],
    Nonaktif: ["bg-raised text-muted", "bg-muted"],
};

// Kiriman yang sudah punya truk tetapi belum berangkat ditampilkan sebagai Dijadwalkan.
export const statusKiriman = (status: unknown, penugasan: unknown) =>
    status === "Menunggu Penjadwalan" && penugasan ? "Dijadwalkan" : String(status ?? "");

export const adalahStatus = (v: unknown): v is string => typeof v === "string" && v in NADA;

export default function Status({ s }: { s: string }) {
    const [pil, titik] = NADA[s] ?? NADA["Menunggu Penjadwalan"];
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${pil}`}>
            <span aria-hidden="true" className={`size-1.5 rounded-full ${titik}`} />
            {s}
        </span>
    );
}
