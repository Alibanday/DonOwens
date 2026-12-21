import type { Metadata } from "next";
import { Archivo, Instrument_Sans } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  axes: ["wdth"],
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
});

export const metadata: Metadata = {
  title: {
    default: "Personal Trainer in Noblesville, IN | Don Owens Fitness",
    template: "%s | Don Owens Fitness",
  },
  description:
    "Personal training, one on one coaching, custom diets and gym staff coaching in Noblesville, Indiana. Forty years of experience. Only 12 clients a month.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" className={`${archivo.variable} ${instrumentSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
