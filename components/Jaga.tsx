import { Suspense } from "react";
import { wajib } from "@/lib/auth/sesi";
import type { Peran } from "@/lib/auth/token";
import Memuat from "./Memuat";

async function Periksa({ peran, children }: { peran: Peran; children: React.ReactNode }) {
    await wajib(peran);
    return children;
}

// Penjaga kedua setelah proxy.ts: isi area hanya dirender untuk peran yang benar.
export default function Jaga({ peran, children }: { peran: Peran; children: React.ReactNode }) {
    return <Suspense fallback={<Memuat apa="halaman" />}><Periksa peran={peran}>{children}</Periksa></Suspense>;
}
