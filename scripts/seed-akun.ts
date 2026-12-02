// Membuat akun demo: 1 akun perusahaan dan 1 akun untuk setiap pelanggan aktif. Aman dijalankan ulang.
// Jalankan setelah db/sql-6-akun-dan-transaksi.sql:  npm run db:seed-akun
import type { RowDataPacket } from "mysql2/promise";
import { hashPassword } from "../lib/auth/password.ts";
import { pool } from "../lib/db/mysql.ts";

const emailPerusahaan = process.env.AKUN_PERUSAHAAN_EMAIL?.trim();
const password = process.env.AKUN_DEMO_PASSWORD ?? "";
if (!emailPerusahaan || password.length < 8) {
    console.error("Isi AKUN_PERUSAHAAN_EMAIL dan AKUN_DEMO_PASSWORD (minimal 8 karakter) di .env.local");
    process.exit(1);
}

const simpan = `INSERT INTO AKUN_PENGGUNA (email, password_hash, peran, id_pelanggan, aktif) VALUES (?, ?, ?, ?, TRUE)
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), aktif = TRUE`;

await pool.execute(simpan, [emailPerusahaan, await hashPassword(password), "perusahaan", null]);
const [pelanggan] = await pool.query<RowDataPacket[]>(
    "SELECT id_pelanggan, email FROM PELANGGAN WHERE status_aktif = TRUE AND email IS NOT NULL ORDER BY id_pelanggan");
for (const p of pelanggan) {
    await pool.execute(simpan, [p.email, await hashPassword(password), "pelanggan", p.id_pelanggan]);
}

console.table([{ email: emailPerusahaan, peran: "perusahaan" },
    ...pelanggan.map((p) => ({ email: p.email, peran: `pelanggan ${p.id_pelanggan}` }))]);
console.log("Semua akun memakai password dari AKUN_DEMO_PASSWORD.");
process.exit(0);
