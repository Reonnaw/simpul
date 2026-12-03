import Ikon from "./Ikon";
import { waktu } from "@/lib/format";

export type Titik = { id?: string; nama: string; rencana?: unknown; aktual?: unknown; selesai: boolean; peran: "asal" | "transit" | "tujuan" };

// Garis waktu rute vertikal: titik selesai hijau, titik berikutnya biru, sisanya kosong.
// `aksi` dirender di bawah titik berikutnya (mis. tombol catat tiba).
// Transit terakhir biasanya cabang tujuan itu sendiri; keduanya digabung supaya kota tujuan tidak tampil dua kali.
function gabungTujuan(titik: Titik[]): Titik[] {
    const [akhir, sebelum] = [titik.at(-1), titik.at(-2)];
    if (!akhir || !sebelum || akhir.peran !== "tujuan" || sebelum.peran !== "transit" || akhir.nama !== sebelum.nama) return titik;
    return [...titik.slice(0, -2), { ...sebelum, peran: "tujuan", selesai: sebelum.selesai || akhir.selesai }];
}

export default function RuteWaktu({ titik: mentah, aksi }: { titik: Titik[]; aksi?: (t: Titik) => React.ReactNode }) {
    const titik = gabungTujuan(mentah);
    const berikut = titik.findIndex((t) => !t.selesai);
    return (
        <ol className="space-y-0">
            {titik.map((t, i) => {
                const terakhir = i === titik.length - 1;
                const jadi = t.selesai, kini = i === berikut;
                const telat = Boolean(t.aktual && t.rencana && String(t.aktual) > String(t.rencana));
                return (
                    <li key={`${t.peran}-${t.nama}-${i}`} className="relative flex gap-3 pb-5 last:pb-0">
                        {!terakhir && <span aria-hidden="true" className={`absolute top-6 bottom-0 left-[11px] w-0.5 ${jadi ? "bg-ok/40" : "bg-line"}`} />}
                        <span aria-hidden="true" className={`relative z-10 mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${
                            jadi ? "bg-ok text-white" : kini ? "bg-surface ring-2 ring-aksen ring-offset-2 ring-offset-surface" : "border-2 border-line-strong bg-surface"}`}>
                            {jadi ? <Ikon nama="centang" className="size-3.5" /> : kini ? <span className="size-2 rounded-full bg-aksen" /> : null}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                                <span className={`font-medium ${kini ? "text-aksen-tua" : ""}`}>{t.nama}</span>
                                <span className="text-xs text-muted">{t.peran === "asal" ? "Berangkat" : t.peran === "tujuan" ? "Tujuan akhir" : "Transit"}</span>
                                <span className="sr-only">{jadi ? "(selesai)" : kini ? "(berikutnya)" : "(belum)"}</span>
                            </p>
                            <p className="text-xs text-muted tabular-nums">
                                Rencana {waktu(t.rencana)}
                                {Boolean(t.aktual) && <span className={telat ? "text-warn" : "text-ok"}> · Tiba {waktu(t.aktual)}{telat ? " (terlambat)" : ""}</span>}
                            </p>
                            {kini && aksi?.(t)}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
