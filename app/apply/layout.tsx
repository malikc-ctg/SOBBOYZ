import type { Metadata, Viewport } from 'next';
import { company } from '@/content/site';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A2E4E',
};

export const metadata: Metadata = {
  metadataBase: new URL(company.siteUrl),
  title: 'Careers and Cleaner Applications | Sea of Blue',
  description:
    'Apply to join the Sea of Blue cleaning and facility services crew across the GTA.',
  alternates: {
    canonical: `${company.siteUrl}/apply`,
  },
  openGraph: {
    title: 'Careers and Cleaner Applications | Sea of Blue',
    description:
      'Apply to join the Sea of Blue cleaning and facility services crew across the GTA.',
    url: `${company.siteUrl}/apply`,
    siteName: company.name,
    locale: 'en_CA',
    type: 'website',
    images: [{ url: company.logo, alt: company.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Careers and Cleaner Applications | Sea of Blue',
    description:
      'Apply to join the Sea of Blue cleaning and facility services crew across the GTA.',
    images: [company.logo],
  },
};

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
