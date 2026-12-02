import type { Metadata } from "next";
import Logo from "@/components/Logo";
import Ikon, { type NamaIkon } from "@/components/Ikon";
import FormMasuk from "./FormMasuk";

export const metadata: Metadata = { title: "Masuk" };

// tujuh cabang dalam posisi kasar barat-ke-timur Pulau Jawa (koordinat gambar, bukan peta)
const CABANG: [string, number, number][] = [
    ["Jakarta", 40, 70], ["Bandung", 92, 118], ["Semarang", 196, 64], ["Yogyakarta", 214, 132],
    ["Surabaya", 330, 76], ["Kediri", 300, 128], ["Malang", 342, 146],
];
const JALUR: [number, number][] = [[0, 1], [0, 2], [2, 3], [2, 4], [4, 5], [4, 6], [1, 3]];

const PERAN: [NamaIkon, string, string][] = [
    ["peta", "Perusahaan", "Pantau cabang, armada, pengiriman, dan setujui cuti pengemudi."],
    ["truk", "Pengemudi", "Lihat tugas dan muatan, perbarui status, catat tiba di transit."],
    ["paket", "Pelanggan", "Pesan pengiriman, lacak posisi barang, dan cek faktur."],
];

function Jaringan() {
    return (
        <svg viewBox="0 0 380 190" className="w-full max-w-md" role="img" aria-label="Jaringan tujuh cabang Simpul di Pulau Jawa">
            {JALUR.map(([a, b]) => (
                <line key={`${a}-${b}`} x1={CABANG[a][1]} y1={CABANG[a][2]} x2={CABANG[b][1]} y2={CABANG[b][2]}
                    stroke="white" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 4" />
            ))}
            {CABANG.map(([nama, x, y], i) => (
                <g key={nama}>
                    <circle cx={x} cy={y} r={i === 0 ? 7 : 5} fill="white" />
                    {i === 0 && <circle cx={x} cy={y} r="13" fill="none" stroke="white" strokeOpacity="0.4" />}
                    <text x={x} y={y - 12} textAnchor="middle" fill="white" fillOpacity="0.85" fontSize="10">{nama}</text>
                </g>
            ))}
        </svg>
    );
}

// pengguna yang sudah masuk diarahkan ke berandanya oleh proxy.ts
export default function HalamanMasuk() {
    return (
        <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
            <section className="relative hidden flex-col justify-between overflow-hidden bg-aksen-tua p-10 text-white lg:flex">
                <div className="flex items-center gap-2.5">
                    <span className="rounded-lg ring-1 ring-white/30"><Logo className="size-9" /></span>
                    <span className="leading-tight">
                        <span className="block font-semibold">Simpul</span>
                        <span className="block text-xs text-white/70">SIM-LOG Jawa</span>
                    </span>
                </div>
                <div className="space-y-8">
                    <div className="max-w-md space-y-3">
                        <h1 className="text-3xl font-semibold tracking-tight text-balance">Satu sistem untuk kantor, armada, dan pelanggan.</h1>
                        <p className="text-sm leading-relaxed text-white/75">Tujuh cabang di Pulau Jawa terhubung dalam satu data: dari pesanan masuk, truk berangkat, sampai faktur terbit.</p>
                    </div>
                    <Jaringan />
                </div>
                <ul className="grid gap-3 xl:grid-cols-3">
                    {PERAN.map(([ikon, judul, isi]) => (
                        <li key={judul} className="rounded-lg bg-white/[0.07] p-3 ring-1 ring-white/15">
                            <p className="flex items-center gap-2 text-sm font-medium"><Ikon nama={ikon} className="size-4" />{judul}</p>
                            <p className="mt-1 text-xs leading-relaxed text-white/70">{isi}</p>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="flex items-center justify-center px-5 py-12">
                <div className="w-full max-w-sm space-y-7">
                    <div className="flex items-center gap-2.5 lg:hidden">
                        <Logo className="size-9" />
                        <span className="leading-tight"><span className="block font-semibold">Simpul</span><span className="block text-xs text-muted">SIM-LOG Jawa</span></span>
                    </div>
                    <div className="space-y-1.5">
                        <h2 className="text-2xl font-semibold tracking-tight">Masuk ke Simpul</h2>
                        <p className="text-sm text-muted">Pakai akun yang diberikan perusahaan. Menu akan menyesuaikan peranmu.</p>
                    </div>
                    <FormMasuk />
                    <p className="text-xs leading-relaxed text-muted">Lupa password atau belum punya akun? Hubungi admin perusahaan di cabang terdekat.</p>
                </div>
            </section>
        </div>
    );
}
