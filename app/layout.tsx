import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Geist, JetBrains_Mono } from "next/font/google";
import { SpotlightProvider } from "@/components/assistant/SpotlightProvider";
import { SpotlightModal } from "@/components/assistant/SpotlightModal";
import { ResumeProvider, ResumeModal } from "@/components/layout/ResumeModal";
import { siteConfig } from "@/content/site-config";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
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
    "Senior AI Engineer on the Ads and Benchmarking team at Toast. Previously at SAP Labs building SAP Joule, where I co-invented a patent-pending AST code-context retrieval engine (95% completeness, 60% lower token cost, 25% higher first-pass accuracy).",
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
      "Senior AI Engineer on Ads and Benchmarking at Toast. Previously at SAP Labs on SAP Joule, co-inventing a patent-pending AST code-context retrieval engine (95% completeness, 60% lower token cost, 25% higher first-pass accuracy).",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name}: Production AI Systems`,
    description:
      "Senior AI Engineer at Toast. Co-inventor of a patent-pending AST code-context retrieval engine for SAP Joule.",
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
      className={`${spaceGrotesk.variable} ${geistSans.variable} ${jetbrainsMono.variable}`}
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
