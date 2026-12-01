import type { Metadata, Viewport } from 'next';
import { SITE_CONFIG } from '@/config/site';
import './globals.css';

export const metadata: Metadata = {
  title: SITE_CONFIG.pageTitle,
  description: SITE_CONFIG.metaDescription,
  alternates: {
    canonical: SITE_CONFIG.canonicalUrl,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: SITE_CONFIG.pageTitle,
    description: SITE_CONFIG.metaDescription,
    url: SITE_CONFIG.canonicalUrl,
    siteName: SITE_CONFIG.businessName,
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
