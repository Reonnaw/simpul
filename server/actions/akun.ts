"use server";
import { redirect } from "next/navigation";
import type { RowDataPacket } from "mysql2/promise";
import { pool } from "@/lib/db/mysql";
import { cocokPassword } from "@/lib/auth/password";
import { hapusSesi, simpanSesi } from "@/lib/auth/sesi";
import { BERANDA, type Peran } from "@/lib/auth/token";

export type HasilMasuk = { galat: string | null; email: string };

// hash pembanding agar waktu respons sama walau email tidak terdaftar
const HASH_KOSONG = "$2b$10$MYX9rrFyEMQGbAr0GL5zC.YotC3CeBYDnFSvZPKxAXPGO57kVVC7K";

export async function masuk(_: HasilMasuk, form: FormData): Promise<HasilMasuk> {
    const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 100);
    const password = String(form.get("password") ?? "").slice(0, 200);
    if (!email || !password) return { galat: "Isi email dan password.", email };

    let tujuan: string;
    try {
        const [rows] = await pool.execute<RowDataPacket[]>(
            `SELECT a.id_akun, a.password_hash, a.peran, a.aktif, a.id_pelanggan, a.id_pengemudi,
                    COALESCE(pl.nama_perusahaan, pg.nama_pengemudi, a.email) AS nama
             FROM AKUN_PENGGUNA a
             LEFT JOIN PELANGGAN pl ON pl.id_pelanggan = a.id_pelanggan
             LEFT JOIN PENGEMUDI pg ON pg.id_pengemudi = a.id_pengemudi
             WHERE a.email = ?`, [email]);
        const akun = rows[0];
        const cocok = await cocokPassword(password, akun?.password_hash ?? HASH_KOSONG);
        if (!akun || !cocok) return { galat: "Email atau password salah.", email };
        if (!akun.aktif) return { galat: "Akun ini belum aktif. Hubungi admin perusahaan.", email };

        await pool.execute("UPDATE AKUN_PENGGUNA SET login_terakhir = NOW() WHERE id_akun = ?", [akun.id_akun]);
        const peran = akun.peran as Peran;
        await simpanSesi({ id: akun.id_akun, peran, nama: akun.nama, pelanggan: akun.id_pelanggan ?? undefined, pengemudi: akun.id_pengemudi ?? undefined });
        tujuan = BERANDA[peran];
    } catch (e) {
        console.error("[masuk]", e);
        return { galat: "Layanan sedang tidak bisa dihubungi. Coba lagi sebentar lagi.", email };
    }
    redirect(tujuan);
}

export async function keluar() {
    await hapusSesi();
    redirect("/masuk");
}
