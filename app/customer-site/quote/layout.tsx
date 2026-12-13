import { buildMetadata } from '@/lib/seo-metadata';

export const metadata = buildMetadata('/quote', { noindex: true });

export default function QuoteRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
