import type { Metadata, Viewport } from "next";
import { Instrument_Sans, IBM_Plex_Mono } from "next/font/google";
import ServiceWorker from "@/components/ServiceWorker";
import "./globals.css";

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-instrument",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Obioma — Measurements in, cutting guide out",
    template: "%s · Obioma",
  },
  description:
    "Free pattern drafting for tailors. Enter a client's measurements and get a printable bodice, sleeve and skirt cutting guide, with fabric yardage, that works offline.",
  applicationName: "Obioma",
  keywords: ["tailoring", "pattern drafting", "Nigeria", "Ankara", "fashion design", "cutting guide", "bodice block"],
  openGraph: {
    type: "website",
    siteName: "Obioma",
    title: "Obioma — Measurements in, cutting guide out",
    description: "Free, offline pattern drafting for tailors. Print a cutting guide from your client's measurements.",
    images: [{ url: "/hero-workshop.jpg", width: 1344, height: 756, alt: "A tailor's cutting table with Ankara fabric, a tape measure, chalk and shears" }],
    locale: "en_NG",
  },
  twitter: {
    card: "summary_large_image",
    title: "Obioma — Measurements in, cutting guide out",
    description: "Free, offline pattern drafting for tailors.",
    images: ["/hero-workshop.jpg"],
  },
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f7f4ee",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${instrument.variable} ${plexMono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
