import Link from "next/link";
import { MarketingHeader } from "@/components/MarketingHeader";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <MarketingHeader />
      <main className="flex-1 w-full">{children}</main>
      <footer className="no-print w-full border-t border-[var(--line)] mt-14">
        <div className="max-w-[1180px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <Link
              href="/"
              className="inline-flex items-center gap-[9px] font-extrabold text-[15px] tracking-[0.16em] text-[#f3f6ff]"
            >
              <span aria-hidden="true" className="text-[#5df0a8] text-xs">
                ▲
              </span>
              <span>BENCHMARKR</span>
            </Link>

            <div className="flex items-center gap-5 text-xs text-[#9aa6c4]">
              <Link href="/features" className="hover:text-[#f3f6ff] transition-colors">
                Features
              </Link>
              <Link href="/pricing" className="hover:text-[#f3f6ff] transition-colors">
                Pricing
              </Link>
              <Link href="/about" className="hover:text-[#f3f6ff] transition-colors">
                About
              </Link>
              <Link href="/analyzer" className="text-[#5df0a8] hover:underline font-semibold">
                Launch App
              </Link>
            </div>
          </div>

          <p className="text-[13px] text-[#6b7796] text-center sm:text-right">
            © 2026 Benchmarker — Built by Sayed Hasan.
          </p>
        </div>
      </footer>
    </div>
  );
}
