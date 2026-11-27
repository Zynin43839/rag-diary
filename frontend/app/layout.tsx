import type { Metadata } from "next";
import { Caveat, Fraunces, Mali, Noto_Sans_Thai, Nunito, Roboto_Mono, Taviraj } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import Providers from "@/utils/providers";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  preload: false,
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  preload: false,
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
  preload: false,
});

// Thai faces (D-15 typography): serif headings, clean body, handwriting accents.
const taviraj = Taviraj({
  variable: "--font-taviraj",
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
});

const notoThai = Noto_Sans_Thai({
  variable: "--font-noto-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
});

const mali = Mali({
  variable: "--font-mali",
  subsets: ["thai", "latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: "RAG-Diary",
  description: "ไดอารี่ส่วนตัวที่ค้นหาและสนทนากับความทรงจำได้ด้วย AI",
  // Private by default: nothing here should appear in a search engine.
  robots: { index: false, follow: false, nocache: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body
        className={`${nunito.variable} ${robotoMono.variable} ${fraunces.variable} ${caveat.variable} ${taviraj.variable} ${notoThai.variable} ${mali.variable} antialiased`}
      >
        <a href="#main" className="pa-skip-link">
          ข้ามไปยังเนื้อหาหลัก
        </a>
        <Providers>
          {children}
        </Providers>
        {/* Vercel's own measurement: page views from the platform, no vendor account
            and no third-party script. Speed Insights would add Core Web Vitals, but the
            CLI refuses to enable it without an interactive paid-tier upgrade, so the
            component is not shipped until that decision is made. */}
        <Analytics />
      </body>
    </html>
  );
}
