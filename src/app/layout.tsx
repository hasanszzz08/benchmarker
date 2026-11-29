import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PlanetBackground } from "@/components/PlanetBackground";
import { SmoothScroll } from "@/components/SmoothScroll";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BenchMarkr — Outmaneuver Your Tech Competitors",
  description:
    "Multi-AI competitor intelligence, weighted CPM scorecards, Blue Ocean strategy maps, sales battlecards, and automated Change Radar — powered by Gemini, Claude & OpenAI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${inter.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-[#04060f] text-[#f3f6ff] font-sans antialiased selection:bg-[#5df0a8]/25 selection:text-[#5df0a8]">
        <PlanetBackground />
        <SmoothScroll />
        <div className="page relative z-[1]" id="top">
          {children}
        </div>
      </body>
    </html>
  );
}
