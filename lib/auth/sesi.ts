// Sesi di sisi server: cookie HTTP-only bertanda tangan. Setiap halaman dan Server Action memanggil wajib() sendiri;
// proxy.ts hanya pemeriksaan awal, bukan satu-satunya penjaga.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { BERANDA, NAMA_COOKIE, UMUR_SESI_DETIK, bacaToken, buatToken, type Peran, type Sesi } from "./token";

export const rahasiaSesi = () => process.env.SESSION_SECRET ?? "";

export async function bacaSesi() {
    await connection(); // masa berlaku dicek terhadap jam saat permintaan, bukan saat prerender
    return bacaToken((await cookies()).get(NAMA_COOKIE)?.value, rahasiaSesi());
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

// belum masuk -> halaman masuk; peran lain -> beranda perannya sendiri
export async function wajib(peran: Peran): Promise<Sesi> {
    const sesi = await bacaSesi();
    if (!sesi) redirect("/masuk");
    if (sesi.peran !== peran) redirect(BERANDA[sesi.peran]);
    return sesi;
}
