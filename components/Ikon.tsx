// Ikon garis 24px, stroke 1.75, satu gaya untuk seluruh aplikasi (tanpa pustaka ikon tambahan).
const JALUR = {
    peta: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14",
    hierarki: "M12 3v5m0 0H6v4m6-4h6v4M4 12h4v4H4zm12 0h4v4h-4zM6 16v5m12-5v5",
    truk: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
    paket: "M12 3 4 7v10l8 4 8-4V7l-8-4Zm0 0v0M4 7l8 4 8-4M12 11v10",
    grafik: "M4 20V10m6 10V4m6 16v-7m4 7H3",
    tabel: "M3 5h18v14H3zM3 10h18M3 15h18M9 5v14",
    database: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
    skema: "M4 4h6v6H4zm10 10h6v6h-6zM7 10v4a2 2 0 0 0 2 2h5",
    terminal: "M4 5h16v14H4zM8 10l2 2-2 2m4 0h4",
    menu: "M4 7h16M4 12h16M4 17h16",
    tutup: "M6 6l12 12M18 6 6 18",
    kanan: "m9 6 6 6-6 6",
    kiri: "m15 6-6 6 6 6",
    bawah: "m6 9 6 6 6-6",
    atas: "m6 15 6-6 6 6",
    panah: "M5 12h14m-5-5 5 5-5 5",
    kode: "m8 8-4 4 4 4m8-8 4 4-4 4",
    pensil: "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4",
    hapus: "M5 7h14M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
    tambah: "M12 5v14M5 12h14",
    muat: "M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4",
    kalender: "M4 6h16v14H4zM4 10h16M8 3v4m8-4v4",
    lisensi: "M3 6h18v12H3zM7 10h4M7 14h6m4-4h.01",
    faktur: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6m-6 4h3",
    keluar: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
    pin: "M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
    centang: "m5 12 5 5 9-10",
    jam: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
    gembok: "M6 11h12v10H6zM8 11V8a4 4 0 1 1 8 0v3",
    pengguna: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
} as const;

export type NamaIkon = keyof typeof JALUR;

export default function Ikon({ nama, className = "size-4" }: { nama: NamaIkon; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
            className={`shrink-0 ${className}`} aria-hidden="true">
            <path d={JALUR[nama]} />
        </svg>
    );
}
