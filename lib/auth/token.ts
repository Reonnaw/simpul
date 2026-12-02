// Token sesi: isi JSON + tanda tangan HMAC-SHA256. Tanpa import Next supaya bisa dipakai proxy, server, dan tes.
import { createHmac, timingSafeEqual } from "node:crypto";

export type Peran = "perusahaan" | "pelanggan" | "pengemudi";
export type Sesi = { id: number; peran: Peran; nama: string; pelanggan?: string; pengemudi?: string; exp: number };

export const NAMA_COOKIE = "sesi";
export const UMUR_SESI_DETIK = 8 * 60 * 60; // satu shift kerja
export const BERANDA: Record<Peran, string> = { perusahaan: "/perusahaan", pelanggan: "/pelanggan", pengemudi: "/pengemudi" };

const tanda = (isi: string, rahasia: string) => createHmac("sha256", rahasia).update(isi).digest("base64url");

export function buatToken(sesi: Sesi, rahasia: string) {
    const isi = Buffer.from(JSON.stringify(sesi)).toString("base64url");
    return `${isi}.${tanda(isi, rahasia)}`;
}

// null bila token rusak, dipalsukan, atau kedaluwarsa
export function bacaToken(token: string | undefined, rahasia: string, sekarang = Date.now()): Sesi | null {
    if (!token || rahasia.length < 32) return null;
    const [isi, ttd] = token.split(".");
    if (!isi || !ttd) return null;
    const a = Buffer.from(ttd), b = Buffer.from(tanda(isi, rahasia));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    try {
        const sesi = JSON.parse(Buffer.from(isi, "base64url").toString()) as Sesi;
        if (!(sesi.peran in BERANDA) || typeof sesi.exp !== "number" || sesi.exp * 1000 <= sekarang) return null;
        return sesi;
    } catch {
        return null;
    }
}
