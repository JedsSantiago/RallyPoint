import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Instrument_Sans } from "next/font/google";
import PageLoader from "@/components/PageLoader";
import ViewSwitch from "@/components/ViewSwitch";
import { CLUB } from "@/lib/config";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-fraunces" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: CLUB.name,
  description: `Book a pickleball court at ${CLUB.name}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrument.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-sand font-sans text-ink">
        <ViewSwitch />
        {children}
        <PageLoader />
      </body>
    </html>
  );
}
