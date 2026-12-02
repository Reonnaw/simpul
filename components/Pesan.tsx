import Ikon from "./Ikon";

// Pesan hasil aksi yang dikirim lewat ?msg= setelah formulir disimpan.
export default function Pesan({ msg }: { msg: unknown }) {
    if (typeof msg !== "string" || !msg) return null;
    return (
        <p role="status" className="flex items-start gap-2 rounded-md border border-aksen/25 bg-aksen-muda px-3 py-2.5 text-sm text-aksen-tua">
            <Ikon nama="centang" className="mt-0.5 size-4" />
            {msg.slice(0, 200)}
        </p>
    );
}
