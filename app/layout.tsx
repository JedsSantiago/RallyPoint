import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { CLUB } from "@/lib/config";
import "./globals.css";

const geistSans = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: CLUB.name,
  description: `Book a pickleball court at ${CLUB.name}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className={`${geistSans.className} min-h-full bg-sand text-ink`}>{children}</body>
    </html>
  );
}
