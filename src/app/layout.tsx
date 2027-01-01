import type { Metadata } from "next";
import "./globals.css";
import SiteShell from "@/components/site-shell";
import DirectGoogleTag from "@/components/direct-google-tag";
import { earlyGoogleTag } from "@/lib/direct-google-tag";


export const metadata: Metadata = {
  metadataBase: new URL("https://fwbmasjid.org"),
  title: {
    default: "Islamic Da’awa Center of Fort Walton Beach",
    template: "%s | Islamic Da’awa Center of Fort Walton Beach",
  },
  description:
    "The Islamic Da’awa Center of Fort Walton Beach (FWB) serves the Muslim community of Fort Walton Beach, Florida with prayer services, Islamic education, and community programs.",
  keywords: [
    "FWB Masjid",
    "FWB",
    "masjid",
    "mosque",
    "Muslim",
    "Florida",
    "prayer times",
    "Jumuah",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://fwbmasjid.org",
    siteName: "Islamic Da’awa Center of Fort Walton Beach",
    title: "Islamic Da’awa Center of Fort Walton Beach",
    description: "Serving the Muslim community of Fort Walton Beach, Florida.",
  },
  twitter: {
    card: "summary",
    title: "Islamic Da’awa Center of Fort Walton Beach",
    description: "Serving the Muslim community of Fort Walton Beach, Florida.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script id="fwb-google-tag-bootstrap" dangerouslySetInnerHTML={{ __html: earlyGoogleTag }} />
      </head>
      <body className="font-sans antialiased">
        <DirectGoogleTag />
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
