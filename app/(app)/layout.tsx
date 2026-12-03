import { Suspense } from "react";
import { redirect } from "next/navigation";
import Nav from "@/components/Nav";
import Memuat from "@/components/Memuat";
import { bacaSesi } from "@/lib/auth/sesi";

// Kerangka semua halaman setelah masuk: menu sesuai peran di kiri, isi di kanan.
async function Kerangka({ children }: { children: React.ReactNode }) {
    const sesi = await bacaSesi();
    if (!sesi) redirect("/keluar");
    return (
        <div className="min-h-screen lg:flex">
            <a href="#isi" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-aksen focus:px-3 focus:py-2 focus:text-white">
                Langsung ke isi
            </a>
            <Nav peran={sesi.peran} nama={sesi.nama} />
            <main id="isi" className="mx-auto w-full max-w-7xl min-w-0 space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</main>
        </div>
    );
}

// sesi dibaca dari cookie saat permintaan, jadi kerangka dialirkan di dalam Suspense
export default function KerangkaAplikasi({ children }: LayoutProps<"/">) {
    return (
        <Suspense fallback={<div className="mx-auto max-w-7xl p-6 lg:pl-72"><Memuat apa="halaman" /></div>}>
            <Kerangka>{children}</Kerangka>
        </Suspense>
    );
}
