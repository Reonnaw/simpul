"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Ikon, { type NamaIkon } from "./Ikon";
import Logo from "./Logo";

const GRUP: { judul: string; menu: [string, string, NamaIkon][] }[] = [
    { judul: "Operasional", menu: [["/", "Peta cabang", "peta"], ["/transaksi", "Pengiriman", "paket"], ["/armada", "Armada", "truk"], ["/hierarki", "Hierarki cabang", "hierarki"]] },
    { judul: "Laporan", menu: [["/analitik", "Analitik", "grafik"], ["/laporan-sql", "Laporan SQL", "tabel"]] },
    { judul: "Basis data", menu: [["/mongo", "MongoDB", "database"], ["/normalisasi", "Skema & normalisasi", "skema"], ["/konsol", "Konsol query", "terminal"]] },
];

function Menu({ path, onPilih }: { path: string; onPilih?: () => void }) {
    return (
        <nav aria-label="Navigasi utama" className="space-y-5">
            {GRUP.map((g) => (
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

function Merek() {
    return (
        <Link href="/" className="flex items-center gap-2.5 rounded-md">
            <Logo className="size-8" />
            <span className="leading-tight">
                <span className="block text-[15px] font-semibold">Simpul</span>
                <span className="block text-xs text-muted">SIM-LOG Jawa</span>
            </span>
        </Link>
    );
}

export default function Nav() {
    const path = usePathname();
    const [buka, setBuka] = useState(false);

    return (
        <>
            <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
                <Merek />
                <button onClick={() => setBuka((b) => !b)} aria-expanded={buka} aria-controls="menu-ponsel"
                    className="inline-flex size-10 items-center justify-center rounded-md text-ink hover:bg-raised">
                    <Ikon nama={buka ? "tutup" : "menu"} className="size-5" />
                    <span className="sr-only">{buka ? "Tutup menu" : "Buka menu"}</span>
                </button>
            </header>
            {buka && (
                <div id="menu-ponsel" className="fixed inset-x-0 top-14 bottom-0 z-20 overflow-y-auto border-t border-line bg-surface px-3 py-4 lg:hidden">
                    <Menu path={path} onPilih={() => setBuka(false)} />
                </div>
            )}
            <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:gap-6 lg:border-r lg:border-line lg:bg-surface lg:px-3 lg:py-5">
                <div className="px-1.5"><Merek /></div>
                <Menu path={path} />
                <p className="mt-auto flex items-center gap-2 px-2.5 text-xs text-muted">
                    <Ikon nama="database" className="size-4" />
                    MySQL (TiDB) · MongoDB Atlas
                </p>
            </aside>
        </>
    );
}
