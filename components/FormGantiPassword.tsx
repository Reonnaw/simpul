import Kepala from "./Kepala";
import Pesan from "./Pesan";
import { gantiPassword } from "@/server/actions/akun";

const isian = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm hover:border-line-strong";

// Halaman ganti password yang sama untuk ketiga peran; aksi memakai akun dari sesi, bukan dari formulir.
export default async function FormGantiPassword({ searchParams }: { searchParams: Promise<{ msg?: string | string[] }> }) {
    const { msg } = await searchParams;
    return (
        <>
            <Kepala judul="Ganti password">Password dipakai bersama email akunmu saat masuk. Gunakan minimal 8 karakter yang tidak dipakai di layanan lain.</Kepala>
            <Pesan msg={msg} />
            <form action={gantiPassword} className="max-w-md space-y-4 rounded-kotak border border-line bg-surface p-5 shadow-kotak">
                <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Password sekarang</span>
                    <input type="password" name="lama" autoComplete="current-password" required className={isian} />
                </label>
                <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Password baru</span>
                    <input type="password" name="baru" autoComplete="new-password" minLength={8} maxLength={72} required className={isian} />
                </label>
                <label className="block space-y-1.5">
                    <span className="text-sm font-medium">Ulangi password baru</span>
                    <input type="password" name="ulangi" autoComplete="new-password" minLength={8} maxLength={72} required className={isian} />
                </label>
                <div className="flex justify-end">
                    <button className="min-h-10 rounded-md bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua">Simpan password</button>
                </div>
            </form>
        </>
    );
}
