import type { Metadata, Viewport } from 'next';
import './customer-site.css';
import { company, seo } from '@/content/site';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A2E4E',
};

export const metadata: Metadata = {
  metadataBase: new URL(company.siteUrl),
  title: seo['/'].title,
  description: seo['/'].description,
};

export default function CustomerSiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
