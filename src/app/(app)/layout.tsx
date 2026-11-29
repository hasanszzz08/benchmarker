import { ReportProvider } from "@/context/ReportContext";
import { AppShell } from "@/components/AppShell";

export default function AppWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReportProvider>
      <AppShell>{children}</AppShell>
    </ReportProvider>
  );
}
