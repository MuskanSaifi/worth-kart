import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SeoFooterSection } from "@/components/layout/SeoFooterSection";
import { SiteChrome } from "@/components/layout/SiteChrome";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://worthkart.in"),
  title: {
    default: "WorthKart - India's Biggest Shopping Destination",
    template: "%s | WorthKart",
  },
  description:
    "Shop online for electronics, fashion, home & more. Best deals, best brands, best prices.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://worthkart.in",
    siteName: "WorthKart",
    title: "WorthKart - India's Biggest Shopping Destination",
    description:
      "Shop online for electronics, fashion, home & more. Best deals, best brands, best prices.",
  },
  twitter: {
    card: "summary_large_image",
    title: "WorthKart - India's Biggest Shopping Destination",
    description:
      "Shop online for electronics, fashion, home & more. Best deals, best brands, best prices.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// Host build workers cannot resolve MongoDB SRV DNS (resolv.conf). Skip
// prerender so pages query Atlas at request time instead of during `next build`.
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background">
        <Providers>
          <SiteChrome
            header={<Header />}
            seoFooter={<SeoFooterSection />}
            footer={<Footer />}
          >
            {children}
          </SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
