import { seo } from '@/content/site';
import { buildMetadata } from '@/lib/seo-metadata';

export const metadata = buildMetadata('/quote');

export default function QuoteRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  void seo;
  return <>{children}</>;
}
