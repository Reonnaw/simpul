// Sesi di sisi server: cookie HTTP-only bertanda tangan. Setiap halaman dan Server Action memanggil wajib() sendiri;
// proxy.ts hanya pemeriksaan awal, bukan satu-satunya penjaga.
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "@/lib/db/mysql";
import { BERANDA, NAMA_COOKIE, UMUR_SESI_DETIK, bacaToken, buatToken, type Peran, type Sesi } from "./token";

export const rahasiaSesi = () => process.env.SESSION_SECRET ?? "";

// Akun yang dinonaktifkan admin langsung kehilangan akses, tidak menunggu cookie kedaluwarsa. Satu kueri per permintaan.
const akunAktif = cache(async (id: number) => {
    const [baris] = await pool.query<RowDataPacket[]>("SELECT aktif FROM AKUN_PENGGUNA WHERE id_akun = ?", [id]);
    return Boolean(baris[0]?.aktif);
});

export async function bacaSesi() {
    await connection(); // masa berlaku dicek terhadap jam saat permintaan, bukan saat prerender
    const sesi = bacaToken((await cookies()).get(NAMA_COOKIE)?.value, rahasiaSesi());
    return sesi && (await akunAktif(sesi.id)) ? sesi : null;
}

export async function simpanSesi(data: Omit<Sesi, "exp">) {
    if (rahasiaSesi().length < 32) throw new Error("SESSION_SECRET belum diisi (minimal 32 karakter)");
    const sesi: Sesi = { ...data, exp: Math.floor(Date.now() / 1000) + UMUR_SESI_DETIK };
    (await cookies()).set(NAMA_COOKIE, buatToken(sesi, rahasiaSesi()), {
        httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: UMUR_SESI_DETIK,
    });
}

export async function hapusSesi() {
    (await cookies()).delete(NAMA_COOKIE);
}

// belum masuk atau akun nonaktif -> /keluar (hapus cookie, lalu ke halaman masuk); peran lain -> beranda perannya sendiri
export async function wajib(peran: Peran): Promise<Sesi> {
    const sesi = await bacaSesi();
    if (!sesi) redirect("/keluar");
    if (sesi.peran !== peran) redirect(BERANDA[sesi.peran]);
    return sesi;
}
