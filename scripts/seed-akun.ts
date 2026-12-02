// Membuat akun demo: 1 akun perusahaan, 1 akun per pelanggan aktif, dan 1 akun per pengemudi aktif. Aman dijalankan ulang.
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

const simpan = `INSERT INTO AKUN_PENGGUNA (email, password_hash, peran, id_pelanggan, id_pengemudi, aktif) VALUES (?, ?, ?, ?, ?, TRUE)
    ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), aktif = TRUE`;

await pool.execute(simpan, [emailPerusahaan, await hashPassword(password), "perusahaan", null, null]);
const [pelanggan] = await pool.query<RowDataPacket[]>(
    "SELECT id_pelanggan, email FROM PELANGGAN WHERE status_aktif = TRUE AND email IS NOT NULL ORDER BY id_pelanggan");
for (const p of pelanggan) {
    await pool.execute(simpan, [p.email, await hashPassword(password), "pelanggan", p.id_pelanggan, null]);
}
// PENGEMUDI tidak punya kolom email, jadi email login dibentuk dari kodenya (pgm001@simpul.test)
const [pengemudi] = await pool.query<RowDataPacket[]>(
    "SELECT id_pengemudi FROM PENGEMUDI WHERE status_ketersediaan <> 'Nonaktif' ORDER BY id_pengemudi");
const emailPengemudi = (id: string) => `${id.toLowerCase()}@simpul.test`;
for (const d of pengemudi) {
    await pool.execute(simpan, [emailPengemudi(d.id_pengemudi), await hashPassword(password), "pengemudi", null, d.id_pengemudi]);
}

console.table([{ email: emailPerusahaan, peran: "perusahaan" },
    ...pelanggan.map((p) => ({ email: p.email, peran: `pelanggan ${p.id_pelanggan}` })),
    ...pengemudi.map((d) => ({ email: emailPengemudi(d.id_pengemudi), peran: `pengemudi ${d.id_pengemudi}` }))]);
console.log("Semua akun memakai password dari AKUN_DEMO_PASSWORD.");
process.exit(0);
