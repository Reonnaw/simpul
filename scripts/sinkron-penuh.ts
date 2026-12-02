// Membangun ulang collection operasional MongoDB dari MySQL (MySQL = sumber utama).
// Jalankan setelah db/sql-6-akun-dan-transaksi.sql:  npm run db:sinkron
import { sinkronPenuh } from "../server/services/sinkron.ts";

console.table(await sinkronPenuh());
console.log("Selesai. Jumlah dokumen tiap collection sekarang sama dengan jumlah baris MySQL.");
process.exit(0);
