import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BenchMarkr — Tech Competitor Analysis MVP",
  description:
    "AI-powered B2B Tech Competitor Intelligence: Feature Matrix, CPM Scorecard & Sales Battlecards using Jina Reader, Claude, OpenAI-compatible gateways, and Gemini.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const storedTheme = localStorage.getItem('benchmarkr_theme');
                  if (storedTheme === 'light') {
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased selection:bg-indigo-500 selection:text-white transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
