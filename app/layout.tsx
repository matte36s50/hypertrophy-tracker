import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { DataProvider } from "@/components/DataProvider";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { RestTimerProvider } from "@/components/RestTimerProvider";
import { AppShell } from "@/components/AppShell";

// Ship font: Hanken Grotesk (weights 400–800), exposed as --font-sans.
// Stored in the repo rather than loaded with next/font/google, which downloads
// it from Google Fonts at build time; Google sometimes answers with file URLs
// Next can't parse, which failed a production build. The file is Google Fonts'
// latin subset of the variable font (v3.013), the same file the app used
// before. Licence: SIL OFL 1.1, in app/fonts/OFL.txt.
const hanken = localFont({
  src: "./fonts/HankenGrotesk-latin-wght.woff2",
  weight: "400 800",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hypertrophy Tracker",
  description:
    "Track your weekly volume, log sets, and know exactly when to add weight.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Lift",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0c100e" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={hanken.variable}>
      <body className="overflow-hidden bg-bg font-sans text-text antialiased">
        <DataProvider>
          <RestTimerProvider>
            <AppShell>{children}</AppShell>
          </RestTimerProvider>
        </DataProvider>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
