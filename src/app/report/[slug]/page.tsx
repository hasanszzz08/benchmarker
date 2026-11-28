import Link from "next/link";
import { getReportBySlug, isSupabaseConfigured } from "@/lib/supabase";
import { ReportDashboard } from "@/components/ReportDashboard";
import { Crosshair, AlertTriangle, ArrowLeft, Share2 } from "lucide-react";

export const dynamic = "force-dynamic";

interface SharedReportPageProps {
  params: Promise<{ slug: string }>;
}

export default async function SharedReportPage({ params }: SharedReportPageProps) {
  const { slug } = await params;
  const supabaseReady = isSupabaseConfigured();
  const record = supabaseReady ? await getReportBySlug(slug) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Shared Report Top Header */}
      <header className="no-print sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold">
              <Crosshair className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
                  Bench<span className="text-indigo-600 dark:text-indigo-400">Markr</span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                  Shared Report
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Read-only Cloud Competitive Intelligence Snapshot
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-sm transition-all"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Analyze Your Product</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {!record ? (
          <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {supabaseReady
                ? "Shared Report Not Found"
                : "Cloud Report Sharing Not Configured"}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {supabaseReady
                ? `We could not find a saved report matching slug "${slug}". It may have expired or been removed.`
                : "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your environment variables to load shared cloud reports."}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition-all"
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
    </div>
  );
}
