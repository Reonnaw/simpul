import type { Metadata } from "next";
import { Suspense } from "react";
import { runSql } from "@/lib/db/mysql";
import { bacaSesi } from "@/lib/auth/sesi";
import { teks, waktu } from "@/lib/format";
import KartuData, { GagalMuat } from "@/components/KartuData";
import Ikon from "@/components/Ikon";
import Kepala from "@/components/Kepala";
import Memuat from "@/components/Memuat";
import Pesan from "@/components/Pesan";
import Status from "@/components/Status";
import type { Peran } from "@/lib/auth/token";
import { LABEL_PERAN } from "@/lib/opsi";
import { aturUlangPassword, buatAkun, tambahPelanggan, ubahAktifAkun } from "@/server/actions/akun";

export const metadata: Metadata = { title: "Akun pengguna" };

const SQL_AKUN = `SELECT a.id_akun, a.email, a.peran, a.aktif, a.login_terakhir,
    COALESCE(pl.nama_perusahaan, pg.nama_pengemudi, 'Admin perusahaan') AS nama
FROM AKUN_PENGGUNA a
LEFT JOIN PELANGGAN pl ON pl.id_pelanggan = a.id_pelanggan
LEFT JOIN PENGEMUDI pg ON pg.id_pengemudi = a.id_pengemudi
ORDER BY FIELD(a.peran, 'perusahaan', 'pelanggan', 'pengemudi'), nama`;

const SQL_CALON_PELANGGAN = `SELECT id_pelanggan, nama_perusahaan FROM PELANGGAN p WHERE status_aktif = TRUE
AND NOT EXISTS (SELECT 1 FROM AKUN_PENGGUNA a WHERE a.id_pelanggan = p.id_pelanggan) ORDER BY nama_perusahaan`;
const SQL_CALON_PENGEMUDI = `SELECT id_pengemudi, nama_pengemudi FROM PENGEMUDI p WHERE status_ketersediaan <> 'Nonaktif'
AND NOT EXISTS (SELECT 1 FROM AKUN_PENGGUNA a WHERE a.id_pengemudi = p.id_pengemudi) ORDER BY nama_pengemudi`;

const isian = "min-h-10 w-full rounded-md border border-line bg-surface px-2.5 text-sm hover:border-line-strong";
const tombol = "min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua";

async function Isi({ searchParams }: { searchParams: PageProps<"/perusahaan/akun">["searchParams"] }) {
    const { msg } = await searchParams;
    const [sesi, akun, pelanggan, pengemudi] = await Promise.all([
        bacaSesi(), runSql(SQL_AKUN), runSql(SQL_CALON_PELANGGAN), runSql(SQL_CALON_PENGEMUDI)]);
    if (akun.error || pelanggan.error || pengemudi.error) {
        console.error("[akun]", akun.error ?? pelanggan.error ?? pengemudi.error);
        return <GagalMuat />;
    }

    return (
        <>
            <Pesan msg={msg} />
            <KartuData title="Tambah pelanggan"
                note="Daftarkan perusahaan mitra yang baru berkontrak. Setelah tersimpan, pelanggan itu muncul di pilihan Buat akun.">
                <form action={tambahPelanggan} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Nama perusahaan</span>
                        <input name="nama_perusahaan" maxLength={100} required className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Penanggung jawab</span>
                        <input name="penanggung_jawab" maxLength={100} required className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Tipe industri <span className="text-xs">(opsional)</span></span>
                        <input name="tipe_industri" maxLength={50} className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Email kantor <span className="text-xs">(opsional)</span></span>
                        <input type="email" name="email" maxLength={100} autoComplete="off" className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">No. telepon <span className="text-xs">(opsional)</span></span>
                        <input type="tel" name="no_telepon" maxLength={20} className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">NPWP <span className="text-xs">(opsional)</span></span>
                        <input name="npwp" maxLength={25} className={isian} />
                    </label>
                    <label className="space-y-1 text-sm sm:col-span-2">
                        <span className="text-muted">Alamat <span className="text-xs">(opsional)</span></span>
                        <input name="alamat_lengkap" maxLength={255} className={isian} />
                    </label>
                    <button className={`${tombol} sm:self-end`}>Simpan pelanggan</button>
                </form>
            </KartuData>

            <KartuData title="Buat akun"
                note="Pelanggan dan pengemudi tidak bisa mendaftar sendiri. Buatkan akunnya di sini, lalu sampaikan email dan password awalnya secara langsung. Pelanggan baru ditambahkan dulu lewat formulir di atas.">
                <form action={buatAkun} className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Pemilik akun</span>
                        <select name="pemilik" required className={isian}>
                            {pelanggan.rows.length > 0 && (
                                <optgroup label="Pelanggan">
                                    {pelanggan.rows.map((p) => <option key={teks(p.id_pelanggan)} value={teks(p.id_pelanggan)}>{teks(p.nama_perusahaan)}</option>)}
                                </optgroup>
                            )}
                            {pengemudi.rows.length > 0 && (
                                <optgroup label="Pengemudi">
                                    {pengemudi.rows.map((p) => <option key={teks(p.id_pengemudi)} value={teks(p.id_pengemudi)}>{teks(p.nama_pengemudi)}</option>)}
                                </optgroup>
                            )}
                            <optgroup label="Kantor">
                                <option value="admin">Admin perusahaan baru</option>
                            </optgroup>
                        </select>
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Email</span>
                        <input type="email" name="email" maxLength={100} autoComplete="off" required className={isian} />
                    </label>
                    <label className="space-y-1 text-sm">
                        <span className="text-muted">Password awal</span>
                        <input type="password" name="password" minLength={8} maxLength={72} autoComplete="new-password" required className={isian} />
                    </label>
                    <button className={tombol}>Buat akun</button>
                </form>
                {pelanggan.rows.length + pengemudi.rows.length === 0 && (
                    <p className="text-sm text-muted">Semua pelanggan aktif dan pengemudi sudah punya akun.</p>
                )}
            </KartuData>

            <KartuData title="Daftar akun" note="Akun yang dinonaktifkan langsung keluar dan tidak bisa masuk sampai diaktifkan lagi.">
                <ul className="divide-y divide-line rounded-md border border-line">
                    {akun.rows.map((a) => {
                        const id = Number(a.id_akun), aktif = Boolean(a.aktif), saya = id === sesi?.id;
                        return (
                            <li key={id}>
                                <details className="group">
                                    <summary className="grid cursor-pointer list-none gap-x-4 gap-y-1 px-4 py-3 hover:bg-bg sm:grid-cols-[minmax(0,1fr)_9rem_11rem_6rem_1rem] sm:items-center">
                                        <span className="min-w-0">
                                            <span className="block truncate font-medium">{teks(a.nama)}{saya && <span className="font-normal text-muted"> (kamu)</span>}</span>
                                            <span className="block truncate text-xs text-muted">{teks(a.email)}</span>
                                        </span>
                                        <span className="text-sm">{LABEL_PERAN[a.peran as Peran]}</span>
                                        <span className="text-xs text-muted tabular-nums">{a.login_terakhir ? `Masuk ${waktu(a.login_terakhir)}` : "Belum pernah masuk"}</span>
                                        <span><Status s={aktif ? "Aktif" : "Nonaktif"} /></span>
                                        <Ikon nama="bawah" className="hidden size-4 text-muted transition-transform group-open:rotate-180 sm:block" />
                                    </summary>
                                    <div className="flex flex-wrap items-end gap-3 border-t border-line bg-bg/60 px-4 py-4">
                                        <form action={aturUlangPassword} className="flex flex-1 flex-wrap items-end gap-3">
                                            <input type="hidden" name="id" value={id} />
                                            <label className="min-w-52 flex-1 space-y-1 text-sm">
                                                <span className="text-muted">Password baru</span>
                                                <input type="password" name="password" minLength={8} maxLength={72} autoComplete="new-password" required className={isian} />
                                            </label>
                                            <button className="min-h-10 rounded-md border border-line bg-surface px-3 text-sm font-medium hover:border-aksen">Atur ulang password</button>
                                        </form>
                                        {!saya && (
                                            <form action={ubahAktifAkun}>
                                                <input type="hidden" name="id" value={id} />
                                                <input type="hidden" name="aktif" value={aktif ? "0" : "1"} />
                                                <button className={`min-h-10 rounded-md border px-3 text-sm font-medium ${aktif ? "border-bad/30 text-bad hover:bg-bad/5" : "border-line bg-surface hover:border-aksen"}`}>
                                                    {aktif ? "Nonaktifkan" : "Aktifkan kembali"}
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </details>
                            </li>
                        );
                    })}
                </ul>
            </KartuData>
        </>
    );
}

export default function AkunPengguna(props: PageProps<"/perusahaan/akun">) {
    return (
        <>
            <Kepala judul="Akun pengguna">Tambah pelanggan baru, buat akun untuk pelanggan dan pengemudi, atur ulang password yang lupa, dan nonaktifkan akun yang tidak dipakai lagi.</Kepala>
            <Suspense fallback={<Memuat apa="akun" />}><Isi searchParams={props.searchParams} /></Suspense>
        </>
    );
}
