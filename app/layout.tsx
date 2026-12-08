import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next"
import { Bricolage_Grotesque, Rethink_Sans } from "next/font/google";
import { siteMetadataBase } from "@/lib/public/seo";
import "./globals.css";

const rethinkSans = Rethink_Sans({
  variable: "--font-rethink-sans",
  subsets: ["latin"],
});


const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage-grotesque",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteMetadataBase(),
  title: "Aarhus Kalender",
  openGraph: {
    type: "website",
    locale: "da_DK",
    siteName: "Aarhus Kalender",
  },
};

export const revalidate = 3600; // 1 hour

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="da"
      className={`${rethinkSans.variable} ${bricolageGrotesque.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>

      <Analytics />
    </html>
  );
}
