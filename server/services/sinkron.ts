// Satu-satunya modul yang menulis data operasional ke MongoDB. MySQL adalah sumber utama:
// setiap perubahan dicatat di ANTREAN_SINKRON dalam transaksi yang sama, lalu diterapkan ke MongoDB setelah COMMIT.
// Import memakai path relatif .ts agar modul ini juga bisa dijalankan langsung oleh `node` (scripts/sinkron-penuh.ts).
import type { Document, Filter, ObjectId } from "mongodb";
import type { FieldPacket, PoolConnection, RowDataPacket } from "mysql2/promise";
import { getDb } from "../../lib/db/mongo.ts";
import { pool } from "../../lib/db/mysql.ts";

// tabel yang dicerminkan beserta kolom kuncinya; AKUN_PENGGUNA sengaja tidak ikut karena berisi password
const TABEL = {
    KANTOR_CABANG: ["id_cabang"],
    PELANGGAN: ["id_pelanggan"],
    KENDARAAN: ["id_kendaraan"],
    PENGEMUDI: ["id_pengemudi"],
    SERTIFIKASI_PENGEMUDI: ["id_pengemudi", "jenis_lisensi"],
    JADWAL_CUTI_PENGEMUDI: ["id_pengemudi", "tanggal_mulai_cuti"],
    OTORISASI_OPERASIONAL: ["id_pengemudi", "id_kendaraan", "id_cabang"],
    PENUGASAN_ARMADA: ["id_penugasan"],
    PENGIRIMAN: ["id_pengiriman"],
    DETAIL_BARANG: ["id_barang"],
    RUTE_TRANSIT: ["id_transit"],
    FAKTUR: ["id_faktur"],
    ASURANSI: ["id_asuransi"],
    PEMBAYARAN: ["id_pembayaran"],
} as const satisfies Record<string, readonly string[]>;

export type TabelSinkron = keyof typeof TABEL;
export type Kunci = Record<string, string>;
type Operasi = "upsert" | "hapus";
// kunci tunggal disimpan sebagai _id teks (KRM001); kunci gabungan memakai ObjectId otomatis
type Dok = Document & { _id: string | ObjectId };
type AturanFk = { anak: string; kolom: string; induk: string; aturan: string };

// merujuk AKUN_PENGGUNA yang tidak disalin, jadi tidak ada artinya di MongoDB
const KOLOM_TIDAK_DISALIN = new Set(["dicatat_oleh"]);
// kode tipe kolom protokol MySQL: TIMESTAMP, DATE, DATETIME, NEWDATE, dan TINYINT
const TIPE_TANGGAL = new Set([7, 10, 12, 14]);
const TIPE_TINY = 1;

const adalahTabel = (t: string): t is TabelSinkron => t in TABEL;

// pool memakai dateStrings, jadi tanggal datang sebagai teks; disimpan sebagai UTC seperti seed MongoDB
function keTanggal(teks: string) {
    return new Date(teks.length === 10 ? teks : teks.replace(" ", "T") + "Z");
}

function ubahNilai(nilai: unknown, kolom: FieldPacket) {
    if (TIPE_TANGGAL.has(kolom.columnType ?? -1) && typeof nilai === "string") return keTanggal(nilai);
    if (kolom.columnType === TIPE_TINY && kolom.columnLength === 1) return Boolean(nilai);
    return nilai;
}

// baris MySQL -> dokumen: NULL tidak ditulis, kunci tunggal menjadi _id, koordinat menjadi GeoJSON
export function keDokumen(tabel: TabelSinkron, baris: Record<string, unknown>, kolom: FieldPacket[]): Document {
    const dok: Document = {};
    for (const k of kolom) {
        const nilai = baris[k.name];
        if (nilai !== null && nilai !== undefined && !KOLOM_TIDAK_DISALIN.has(k.name)) dok[k.name] = ubahNilai(nilai, k);
    }
    const kunci = TABEL[tabel];
    if (kunci.length === 1) {
        dok._id = dok[kunci[0]];
        delete dok[kunci[0]];
    }
    if (typeof dok.latitude === "number" && typeof dok.longitude === "number") {
        dok.lokasi = { type: "Point", coordinates: [dok.longitude, dok.latitude] };
    }
    delete dok.latitude;
    delete dok.longitude;
    return dok;
}

// filter MongoDB dari nilai kunci MySQL (baris atau isi ANTREAN_SINKRON.kunci)
export function filterKunci(tabel: TabelSinkron, nilai: Record<string, unknown>): Filter<Dok> {
    const kolom = TABEL[tabel];
    for (const k of kolom) if (nilai[k] === undefined || nilai[k] === null) throw new Error(`Kunci ${tabel}.${k} kosong`);
    if (kolom.length === 1) return { _id: String(nilai[kolom[0]]) };
    return Object.fromEntries(kolom.map((k) => {
        const v = nilai[k];
        return [k, typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? keTanggal(v) : v];
    }));
}

let aturanFk: Promise<AturanFk[]> | undefined;

// aturan ON DELETE dibaca dari INFORMATION_SCHEMA agar CASCADE / SET NULL di MongoDB selalu sama dengan DDL
function bacaAturanFk() {
    if (!aturanFk) {
        aturanFk = pool.query<RowDataPacket[]>(
            `SELECT k.TABLE_NAME AS anak, k.COLUMN_NAME AS kolom, k.REFERENCED_TABLE_NAME AS induk, r.DELETE_RULE AS aturan
             FROM information_schema.KEY_COLUMN_USAGE k
             JOIN information_schema.REFERENTIAL_CONSTRAINTS r
               ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME AND r.TABLE_NAME = k.TABLE_NAME
             WHERE k.CONSTRAINT_SCHEMA = DATABASE() AND k.REFERENCED_TABLE_NAME IS NOT NULL`,
        ).then(([baris]) => baris as AturanFk[]);
        aturanFk.catch(() => { aturanFk = undefined; });
    }
    return aturanFk;
}

async function hapusBertingkat(tabel: TabelSinkron, kunci: Record<string, unknown>) {
    const db = await getDb();
    await db.collection<Dok>(tabel).deleteOne(filterKunci(tabel, kunci));
    // tabel berkunci gabungan tidak dirujuk FK mana pun, jadi tidak punya anak
    if (TABEL[tabel].length > 1) return;
    const id = Object.values(kunci)[0];
    for (const fk of await bacaAturanFk()) {
        if (fk.induk !== tabel || !adalahTabel(fk.anak)) continue;
        const anak = db.collection<Dok>(fk.anak);
        if (fk.aturan === "SET NULL") {
            await anak.updateMany({ [fk.kolom]: id }, { $unset: { [fk.kolom]: "" } });
        } else if (fk.aturan === "CASCADE") {
            const kolomAnak = TABEL[fk.anak];
            if (kolomAnak.length > 1) {
                await anak.deleteMany({ [fk.kolom]: id });
                continue;
            }
            for (const idAnak of await anak.distinct("_id", { [fk.kolom]: id })) {
                await hapusBertingkat(fk.anak, { [kolomAnak[0]]: idAnak });
            }
        }
    }
}

async function upsert(tabel: TabelSinkron, kunci: Kunci) {
    const kolom = TABEL[tabel];
    // nama tabel dan kolom berasal dari daftar TABEL di atas, bukan dari input pengguna
    const [baris, field] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM ${tabel} WHERE ${kolom.map((k) => `${k} = ?`).join(" AND ")}`,
        kolom.map((k) => kunci[k]),
    );
    // baris sudah terhapus lagi sebelum antrean diproses: samakan dengan menghapus
    if (baris.length === 0) return hapusBertingkat(tabel, kunci);
    const db = await getDb();
    await db.collection<Dok>(tabel).replaceOne(filterKunci(tabel, kunci), keDokumen(tabel, baris[0], field), { upsert: true });
}

// dipanggil di dalam transaksi MySQL, sebelum COMMIT
export async function antre(conn: PoolConnection, tabel: TabelSinkron, kunci: Kunci, operasi: Operasi = "upsert") {
    filterKunci(tabel, kunci);
    await conn.execute("INSERT INTO ANTREAN_SINKRON (tabel, kunci, operasi) VALUES (?, ?, ?)",
        [tabel, JSON.stringify(kunci), operasi]);
}

export type HasilAntrean = { diterapkan: number; tertunda: number; error: string | null };

// shortcut: dua proses yang berjalan bersamaan bisa saling mendahului pada kunci yang sama; tambahkan kunci global (GET_LOCK) bila penggunanya banyak.
export async function prosesAntrean(): Promise<HasilAntrean> {
    const [antrean] = await pool.query<RowDataPacket[]>(
        "SELECT id, tabel, kunci, operasi FROM ANTREAN_SINKRON WHERE selesai_pada IS NULL ORDER BY id LIMIT 200");
    let diterapkan = 0;
    let error: string | null = null;
    for (const a of antrean) {
        try {
            if (!adalahTabel(a.tabel)) throw new Error(`Tabel ${a.tabel} tidak disinkronkan`);
            const kunci: Kunci = typeof a.kunci === "string" ? JSON.parse(a.kunci) : a.kunci;
            await (a.operasi === "hapus" ? hapusBertingkat(a.tabel, kunci) : upsert(a.tabel, kunci));
            await pool.execute("UPDATE ANTREAN_SINKRON SET selesai_pada = NOW(), error_terakhir = NULL WHERE id = ?", [a.id]);
            diterapkan++;
        } catch (e) {
            error = (e as Error).message;
            await pool.execute("UPDATE ANTREAN_SINKRON SET percobaan = percobaan + 1, error_terakhir = ? WHERE id = ?",
                [error.slice(0, 255), a.id]);
            // berhenti di kegagalan pertama agar urutan perubahan tetap terjaga
            break;
        }
    }
    return { diterapkan, tertunda: await jumlahTertunda(), error };
}

export async function jumlahTertunda() {
    const [[{ n }]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM ANTREAN_SINKRON WHERE selesai_pada IS NULL");
    return Number(n);
}

// membangun ulang seluruh collection operasional dari MySQL; dokumen tanpa baris MySQL dihapus
export async function sinkronPenuh() {
    const db = await getDb();
    const [[{ batas }]] = await pool.query<RowDataPacket[]>("SELECT COALESCE(MAX(id), 0) AS batas FROM ANTREAN_SINKRON");
    const jumlah: Partial<Record<TabelSinkron, number>> = {};
    for (const tabel of Object.keys(TABEL) as TabelSinkron[]) {
        const [baris, field] = await pool.query<RowDataPacket[]>(`SELECT * FROM ${tabel}`);
        const koleksi = db.collection<Dok>(tabel);
        const filter = baris.map((b) => filterKunci(tabel, b));
        if (baris.length) {
            await koleksi.bulkWrite(baris.map((b, i) => ({
                replaceOne: { filter: filter[i], replacement: keDokumen(tabel, b, field), upsert: true },
            })));
        }
        await koleksi.deleteMany(filter.length ? { $nor: filter } : {});
        jumlah[tabel] = baris.length;
    }
    await pool.execute("UPDATE ANTREAN_SINKRON SET selesai_pada = NOW() WHERE selesai_pada IS NULL AND id <= ?", [batas]);
    return jumlah;
}
