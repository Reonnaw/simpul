// Tanda Simpul: tiga cabang yang terhubung di satu simpul. Gambar yang sama ada di app/icon.svg untuk favicon.
export default function Logo({ className = "size-8" }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#2453c7" />
            <path d="M16 16 9 9.5M16 16l7.5-5M16 16v8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="16" r="3.4" fill="#fff" />
            <circle cx="8.5" cy="9" r="2.3" fill="#fff" />
            <circle cx="24" cy="10.5" r="2.3" fill="#fff" />
            <circle cx="16" cy="24.5" r="2.3" fill="#fff" />
        </svg>
    );
}
