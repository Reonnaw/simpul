"use server";
import { redirect } from "next/navigation";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { pool } from "@/lib/db/mysql";
import { cocokPassword, hashPassword } from "@/lib/auth/password";
import { bacaSesi, hapusSesi, simpanSesi, wajib } from "@/lib/auth/sesi";
import { antre } from "@/server/services/sinkron";
import { Galat, ambil, catat, kembali, nomorBaru, opsional, simpan } from "@/server/services/tulis";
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

// --- kelola akun oleh admin perusahaan; AKUN_PENGGUNA tidak disalin ke MongoDB, jadi tanpa antrean sinkron ---
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function passwordBaru(form: FormData, k = "password") {
    const v = String(form.get(k) ?? "");
    if (v.length < 8) throw new Galat("Password minimal 8 karakter.");
    if (new TextEncoder().encode(v).length > 72) throw new Galat("Password terlalu panjang (maksimal 72 karakter).");
    return v;
}

const idAkun = (form: FormData) => {
    const id = Number(form.get("id"));
    if (!Number.isInteger(id) || id <= 0) throw new Galat("Akun tidak valid.");
    return id;
};

// data perusahaan pelanggan baru; akun masuknya dibuat terpisah lewat buatAkun
export async function tambahPelanggan(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = "";
    kembali("/perusahaan/akun", await simpan("tambahPelanggan", async (conn) => {
        const nama = ambil(form, "nama_perusahaan", 100);
        const penanggungJawab = ambil(form, "penanggung_jawab", 100);
        const email = opsional(form, "email", 100)?.toLowerCase() ?? null;
        if (email && !EMAIL.test(email)) throw new Galat("Tulis alamat email yang benar.");
        const npwp = opsional(form, "npwp", 25);

        // NULL tidak pernah sama dengan NULL, jadi isian kosong tidak dianggap kembar
        const [kembar] = await conn.query<RowDataPacket[]>(
            "SELECT email FROM PELANGGAN WHERE email = ? OR npwp = ? LIMIT 1", [email, npwp]);
        if (kembar.length > 0) throw new Galat(email && kembar[0].email === email ? "Email itu sudah dipakai pelanggan lain." : "NPWP itu sudah terdaftar.");

        id = await nomorBaru(conn, "PLG");
        await conn.execute(
            `INSERT INTO PELANGGAN (id_pelanggan, nama_perusahaan, penanggung_jawab, email, npwp, no_telepon, alamat_lengkap, tipe_industri)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, nama, penanggungJawab, email, npwp, opsional(form, "no_telepon", 20), opsional(form, "alamat_lengkap", 255), opsional(form, "tipe_industri", 50)]);
        await antre(conn, "PELANGGAN", { id_pelanggan: id });
        return `Pelanggan ${id} (${nama}) tersimpan. Buatkan akunnya di formulir Buat akun.`;
    }, () => catat(sesi, "INSERT", { id_pelanggan: id })));
}

// pemilik: "admin", PLG001 (pelanggan), atau PGM001 (pengemudi)
export async function buatAkun(form: FormData) {
    const sesi = await wajib("perusahaan");
    let email = "";
    kembali("/perusahaan/akun", await simpan("buatAkun", async (conn) => {
        const pemilik = String(form.get("pemilik") ?? "");
        email = String(form.get("email") ?? "").trim().toLowerCase();
        if (!EMAIL.test(email) || email.length > 100) throw new Galat("Tulis alamat email yang benar.");
        const hash = await hashPassword(passwordBaru(form));

        let peran: Peran = "perusahaan", pelanggan: string | null = null, pengemudi: string | null = null;
        if (/^PLG\d{3}$/.test(pemilik)) {
            const [p] = await conn.query<RowDataPacket[]>(
                `SELECT 1 FROM PELANGGAN WHERE id_pelanggan = ? AND status_aktif = TRUE
                 AND NOT EXISTS (SELECT 1 FROM AKUN_PENGGUNA a WHERE a.id_pelanggan = ?) FOR UPDATE`, [pemilik, pemilik]);
            if (p.length === 0) throw new Galat("Pelanggan itu tidak aktif atau sudah punya akun.");
            peran = "pelanggan"; pelanggan = pemilik;
        } else if (/^PGM\d{3}$/.test(pemilik)) {
            const [p] = await conn.query<RowDataPacket[]>(
                `SELECT 1 FROM PENGEMUDI WHERE id_pengemudi = ? AND status_ketersediaan <> 'Nonaktif'
                 AND NOT EXISTS (SELECT 1 FROM AKUN_PENGGUNA a WHERE a.id_pengemudi = ?) FOR UPDATE`, [pemilik, pemilik]);
            if (p.length === 0) throw new Galat("Pengemudi itu nonaktif atau sudah punya akun.");
            peran = "pengemudi"; pengemudi = pemilik;
        } else if (pemilik !== "admin") {
            throw new Galat("Pilih pemilik akun.");
        }

        const [dipakai] = await conn.query<RowDataPacket[]>("SELECT 1 FROM AKUN_PENGGUNA WHERE email = ?", [email]);
        if (dipakai.length > 0) throw new Galat("Email itu sudah dipakai akun lain.");
        await conn.execute(
            "INSERT INTO AKUN_PENGGUNA (email, password_hash, peran, id_pelanggan, id_pengemudi, aktif) VALUES (?, ?, ?, ?, ?, TRUE)",
            [email, hash, peran, pelanggan, pengemudi]);
        return `Akun ${email} dibuat. Sampaikan password awalnya langsung kepada pemilik akun.`;
    }, () => catat(sesi, "INSERT", { akun: email })));
}

export async function aturUlangPassword(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = 0;
    kembali("/perusahaan/akun", await simpan("aturUlangPassword", async (conn) => {
        id = idAkun(form);
        const hash = await hashPassword(passwordBaru(form));
        const [hasil] = await conn.execute<ResultSetHeader>("UPDATE AKUN_PENGGUNA SET password_hash = ? WHERE id_akun = ?", [hash, id]);
        if (hasil.affectedRows === 0) throw new Galat("Akun tidak ditemukan.");
        return "Password diatur ulang. Sampaikan password barunya langsung kepada pemilik akun.";
    }, () => catat(sesi, "UPDATE", { id_akun: id, ubah: "password" })));
}

export async function ubahAktifAkun(form: FormData) {
    const sesi = await wajib("perusahaan");
    let id = 0;
    const aktif = form.get("aktif") === "1";
    kembali("/perusahaan/akun", await simpan("ubahAktifAkun", async (conn) => {
        id = idAkun(form);
        if (id === sesi.id && !aktif) throw new Galat("Akunmu sendiri tidak bisa dinonaktifkan.");
        const [hasil] = await conn.execute<ResultSetHeader>("UPDATE AKUN_PENGGUNA SET aktif = ? WHERE id_akun = ?", [aktif, id]);
        if (hasil.affectedRows === 0) throw new Galat("Akun tidak ditemukan.");
        return aktif ? "Akun diaktifkan kembali." : "Akun dinonaktifkan. Pemiliknya langsung keluar dan tidak bisa masuk lagi.";
    }, () => catat(sesi, "UPDATE", { id_akun: id, aktif })));
}

// dipakai ketiga peran untuk akunnya sendiri
export async function gantiPassword(form: FormData) {
    const sesi = await bacaSesi();
    if (!sesi) redirect("/keluar");
    kembali(`/${sesi.peran}/password`, await simpan("gantiPassword", async (conn) => {
        const lama = String(form.get("lama") ?? "");
        const baru = passwordBaru(form, "baru");
        if (baru !== String(form.get("ulangi") ?? "")) throw new Galat("Ulangi password baru dengan sama persis.");
        if (baru === lama) throw new Galat("Password baru harus berbeda dari yang lama.");
        const [akun] = await conn.query<RowDataPacket[]>("SELECT password_hash FROM AKUN_PENGGUNA WHERE id_akun = ? FOR UPDATE", [sesi.id]);
        if (akun.length === 0 || !(await cocokPassword(lama, akun[0].password_hash))) throw new Galat("Password lama salah.");
        await conn.execute("UPDATE AKUN_PENGGUNA SET password_hash = ? WHERE id_akun = ?", [await hashPassword(baru), sesi.id]);
        return "Password berhasil diganti. Pakai password baru saat masuk berikutnya.";
    }));
}
