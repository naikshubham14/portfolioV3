import type { Metadata, Viewport } from "next";
import { Inter_Tight, Geist, JetBrains_Mono } from "next/font/google";
import { SpotlightProvider } from "@/components/assistant/SpotlightProvider";
import { SpotlightModal } from "@/components/assistant/SpotlightModal";
import { ResumeProvider, ResumeModal } from "@/components/layout/ResumeModal";
import { siteConfig } from "@/content/site-config";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

const geistSans = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-geist-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.domain),
  title: `${siteConfig.name} | ${siteConfig.role}`,
  description:
    "Senior AI Engineer at Toast, working on Ads and Insights. Previously at SAP Labs on SAP Joule, co-inventing a patent-pending code-context retrieval framework with 95% completeness and ~60% lower token cost.",
  keywords: [
    "Shubham Naik",
    "Senior AI Engineer",
    "Production AI Systems",
    "Agentic AI",
    "Enterprise RAG",
    "Toast",
    "SAP Joule",
    "AI Architecture Advisory",
    "LLMOps",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.domain }],
  creator: siteConfig.name,
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.domain,
    siteName: siteConfig.name,
    title: `${siteConfig.name}: Production AI Systems`,
    description:
      "Senior AI Engineer at Toast. Previously at SAP Labs on SAP Joule, co-inventing a patent-pending code-context retrieval framework (95% vs. 65% completeness, ~60% lower token cost).",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name}: Production AI Systems`,
    description:
      "Senior AI Engineer at Toast. Co-inventor of a patent-pending code-context retrieval framework for SAP Joule.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#070709",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${interTight.variable} ${geistSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <SpotlightProvider>
          <ResumeProvider>
            {children}
            <SpotlightModal />
            <ResumeModal />
          </ResumeProvider>
        </SpotlightProvider>
      </body>
    </html>
  );
}
