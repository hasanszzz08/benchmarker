import Link from "next/link";
import { getReportBySlug, isSupabaseConfigured } from "@/lib/supabase";
import { ReportDashboard } from "@/components/ReportDashboard";
import { AlertTriangle, ArrowLeft, Share2 } from "lucide-react";

export const dynamic = "force-dynamic";

interface SharedReportPageProps {
  params: Promise<{ slug: string }>;
}

export default async function SharedReportPage({ params }: SharedReportPageProps) {
  const { slug } = await params;
  const supabaseReady = isSupabaseConfigured();
  const record = supabaseReady ? await getReportBySlug(slug) : null;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Shared Report Top Header over hero scrim */}
      <header className="no-print hero-scrim w-full">
        <nav className="max-w-[1180px] mx-auto px-6 py-[22px] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="inline-flex items-center gap-[9px] font-extrabold text-[19px] tracking-[0.16em] text-[#f3f6ff]">
              <span aria-hidden="true" className="text-[#5df0a8] text-[14px] -translate-y-[1px]">
                ▲
              </span>
              <span>BENCHMARKR</span>
            </span>
            <span className="hidden sm:inline-block px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/30">
              Shared Report
            </span>
          </Link>

          <Link
            href="/analyzer"
            className="btn btn-primary !py-2 !px-4 text-xs font-bold"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Analyze Your Product</span>
          </Link>
        </nav>
      </header>

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {!record ? (
          <div className="max-w-xl mx-auto glass-panel-strong p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#ffd27a]/15 text-[#ffd27a] border border-[#ffd27a]/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#f3f6ff]">
              {supabaseReady
                ? "Shared Report Not Found"
                : "Cloud Report Sharing Not Configured"}
            </h1>
            <p className="text-sm text-[#9aa6c4] leading-relaxed">
              {supabaseReady
                ? `We could not find a saved report matching slug "${slug}". It may have expired or been removed.`
                : "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment variables to load shared cloud reports."}
            </p>
            <Link
              href="/"
              className="btn btn-primary !py-2.5 !px-5 text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to BenchMarkr</span>
            </Link>
          </div>
        ) : (
          <ReportDashboard
            data={record.report_data}
            readOnly
            shareUrl={`/report/${record.slug}`}
          />
        )}
      </main>

      <footer className="no-print w-full border-t border-[var(--line)] mt-12">
        <div className="max-w-[1180px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-[9px] font-extrabold text-[15px] tracking-[0.16em] text-[#f3f6ff]">
            <span aria-hidden="true" className="text-[#5df0a8] text-xs">
              ▲
            </span>
            <span>BENCHMARKR</span>
          </div>
          <p className="text-[13px] text-[#6b7796]">
            © 2026 Benchmarker — Built by Sayed Hasan.
          </p>
        </div>
      </footer>
    </div>
  );
}
