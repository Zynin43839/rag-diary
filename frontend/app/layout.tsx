import type { Metadata, Viewport } from "next";
import { Fraunces, Mali, Noto_Sans_Thai, Nunito, Taviraj } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import Providers from "@/utils/providers";

/**
 * Five families, down from seven.
 *
 * `Caveat` was Latin-only handwriting; Mali is a Thai face that also carries Latin, so the
 * handwritten accents render from one family instead of two. `Roboto Mono` was used for
 * two short strings (the demo credentials); the system monospace stack looks the same there
 * and costs nothing. The seven families together were 816 KB, paid before the first paint.
 */
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  preload: false,
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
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
  // One weight: every handwritten accent is regular. The 600 file was 40 KB nothing used.
  weight: ["400"],
  // Used for one handwritten line; preloading it would block the two faces that carry
  // every other word (Noto Sans Thai for the body, Taviraj for the headings).
  preload: false,
});

export const metadata: Metadata = {
  title: "RAG-Diary",
  description: "ไดอารี่ส่วนตัวที่ค้นหาและสนทนากับความทรงจำได้ด้วย AI",
  // Private by default: nothing here should appear in a search engine.
  robots: { index: false, follow: false, nocache: true },
};

/**
 * `viewport-fit=cover` is what makes `env(safe-area-inset-*)` non-zero on iOS. Without it
 * the mobile nav's `pb-[env(safe-area-inset-bottom)]` resolves to 0 and the bar sits under
 * the home indicator (found on 30 Nov 2026 while adding the device-simulation tests).
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body
        className={`${nunito.variable} ${fraunces.variable} ${taviraj.variable} ${notoThai.variable} ${mali.variable} antialiased`}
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
