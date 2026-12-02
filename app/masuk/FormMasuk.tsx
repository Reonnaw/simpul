"use client";
import { useActionState } from "react";
import { masuk, type HasilMasuk } from "@/server/actions/akun";
import Ikon from "@/components/Ikon";

const AWAL: HasilMasuk = { galat: null, email: "" };
const isian = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm hover:border-line-strong";

export default function FormMasuk() {
    const [hasil, kirim, menunggu] = useActionState(masuk, AWAL);
    return (
        <form action={kirim} className="space-y-4" noValidate>
            {hasil.galat && (
                <p role="alert" className="flex items-start gap-2 rounded-md border border-bad/30 bg-bad/5 px-3 py-2.5 text-sm text-bad">
                    <Ikon nama="gembok" className="mt-0.5 size-4" />
                    {hasil.galat}
                </p>
            )}
            <label className="block space-y-1.5">
                <span className="text-sm font-medium">Email</span>
                <input name="email" type="email" autoComplete="username" required defaultValue={hasil.email} className={isian} placeholder="nama@perusahaan.co.id" />
            </label>
            <label className="block space-y-1.5">
                <span className="text-sm font-medium">Password</span>
                <input name="password" type="password" autoComplete="current-password" required className={isian} />
            </label>
            <button disabled={menunggu} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-aksen px-4 text-sm font-medium text-white hover:bg-aksen-tua disabled:opacity-70">
                {menunggu && <Ikon nama="muat" className="size-4 animate-spin motion-reduce:animate-none" />}
                {menunggu ? "Memeriksa…" : "Masuk"}
            </button>
        </form>
    );
}
