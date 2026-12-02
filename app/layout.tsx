import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
    title: { default: "Simpul · SIM-LOG", template: "%s · Simpul" },
    description: "Sistem informasi manajemen logistik dan rantai pasok untuk perusahaan, pengemudi, dan pelanggan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="id" className={`${geist.variable} ${geistMono.variable}`}>
            <body className="min-h-screen font-sans text-[15px] antialiased">{children}</body>
        </html>
    );
}
