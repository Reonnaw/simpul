"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Peran } from "@/lib/auth/token";
import { LABEL_PERAN } from "@/lib/opsi";
import { keluar } from "@/server/actions/akun";
import Ikon, { type NamaIkon } from "./Ikon";
import Logo from "./Logo";

type Grup = { judul: string; menu: [string, string, NamaIkon][] };

const MENU: Record<Peran, Grup[]> = {
    perusahaan: [
        { judul: "Operasional", menu: [["/perusahaan", "Peta cabang", "peta"], ["/perusahaan/pengiriman", "Pengiriman", "paket"],
            ["/perusahaan/armada", "Armada", "truk"], ["/perusahaan/hierarki", "Hierarki cabang", "hierarki"]] },
        { judul: "Pengemudi", menu: [["/perusahaan/cuti", "Pengajuan cuti", "kalender"]] },
        { judul: "Keuangan", menu: [["/perusahaan/faktur", "Faktur & pembayaran", "faktur"]] },
        { judul: "Laporan", menu: [["/perusahaan/analitik", "Laporan & analitik", "grafik"]] },
        { judul: "Akun", menu: [["/perusahaan/akun", "Akun pengguna", "pengguna"], ["/perusahaan/password", "Ganti password", "gembok"]] },
    ],
    pengemudi: [
        { judul: "Pekerjaan", menu: [["/pengemudi", "Tugas saya", "truk"], ["/pengemudi/lisensi", "Lisensi & cuti", "lisensi"]] },
        { judul: "Akun", menu: [["/pengemudi/password", "Ganti password", "gembok"]] },
    ],
    pelanggan: [
        { judul: "Pengiriman", menu: [["/pelanggan", "Pengiriman saya", "paket"], ["/pelanggan/pesan", "Pesan pengiriman", "tambah"]] },
        { judul: "Tagihan", menu: [["/pelanggan/faktur", "Faktur", "faktur"]] },
        { judul: "Akun", menu: [["/pelanggan/password", "Ganti password", "gembok"]] },
    ],
};


function Menu({ peran, path, onPilih }: { peran: Peran; path: string; onPilih?: () => void }) {
    return (
        <nav aria-label="Navigasi utama" className="space-y-5">
            {MENU[peran].map((g) => (
                <div key={g.judul} className="space-y-0.5">
                    <p className="px-2.5 pb-1 text-xs font-medium text-muted">{g.judul}</p>
                    {g.menu.map(([href, label, ikon]) => {
                        const aktif = path === href;
                        return (
                            <Link key={href} href={href} onClick={onPilih} aria-current={aktif ? "page" : undefined}
                                className={`flex min-h-10 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${
                                    aktif ? "bg-aksen-muda font-medium text-aksen-tua" : "text-ink/80 hover:bg-raised hover:text-ink"}`}>
                                <Ikon nama={ikon} className={`size-[18px] ${aktif ? "text-aksen" : "text-muted"}`} />
                                {label}
                            </Link>
                        );
                    })}
                </div>
            ))}
        </nav>
    );
}

function Merek({ beranda }: { beranda: string }) {
    return (
        <Link href={beranda} className="flex items-center gap-2.5 rounded-md">
            <Logo className="size-8" />
            <span className="leading-tight">
                <span className="block text-[15px] font-semibold">Simpul</span>
                <span className="block text-xs text-muted">SIM-LOG Jawa</span>
            </span>
        </Link>
    );
}

const inisial = (nama: string) => nama.split(/\s+/).filter((k) => /^[A-Za-z]/.test(k) && !/^(PT|CV)$/i.test(k)).slice(0, 2).map((k) => k[0]).join("").toUpperCase();

function Pengguna({ peran, nama }: { peran: Peran; nama: string }) {
    return (
        <div className="flex items-center gap-2.5 border-t border-line pt-4">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-aksen-muda text-xs font-semibold text-aksen-tua">
                {inisial(nama) || "S"}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-sm font-medium">{nama}</span>
                <span className="block text-xs text-muted">{LABEL_PERAN[peran]}</span>
            </span>
            <form action={keluar}>
                <button className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-raised hover:text-ink">
                    <Ikon nama="keluar" className="size-[18px]" />
                    <span className="sr-only">Keluar</span>
                </button>
            </form>
        </div>
    );
}

export default function Nav({ peran, nama }: { peran: Peran; nama: string }) {
    const path = usePathname();
    const [buka, setBuka] = useState(false);
    const beranda = MENU[peran][0].menu[0][0];

    return (
        <>
            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
                <Merek beranda={beranda} />
                <button onClick={() => setBuka((b) => !b)} aria-expanded={buka} aria-controls="menu-ponsel"
                    className="inline-flex size-10 items-center justify-center rounded-md text-ink hover:bg-raised">
                    <Ikon nama={buka ? "tutup" : "menu"} className="size-5" />
                    <span className="sr-only">{buka ? "Tutup menu" : "Buka menu"}</span>
                </button>
            </header>
            {buka && (
                <div id="menu-ponsel" className="fixed inset-x-0 top-14 bottom-0 z-20 flex flex-col gap-6 overflow-y-auto border-t border-line bg-surface px-3 py-4 lg:hidden">
                    <Menu peran={peran} path={path} onPilih={() => setBuka(false)} />
                    <div className="mt-auto px-1.5"><Pengguna peran={peran} nama={nama} /></div>
                </div>
            )}
            <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:gap-6 lg:border-r lg:border-line lg:bg-surface lg:px-3 lg:py-5">
                <div className="px-1.5"><Merek beranda={beranda} /></div>
                <Menu peran={peran} path={path} />
                <div className="mt-auto px-1.5"><Pengguna peran={peran} nama={nama} /></div>
            </aside>
        </>
    );
}
