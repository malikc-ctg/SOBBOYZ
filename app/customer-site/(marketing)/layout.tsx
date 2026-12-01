import { SiteHeader } from '@/components/customer-site/SiteHeader';
import { SiteFooter } from '@/components/customer-site/SiteFooter';
import { MobileBar } from '@/components/customer-site/MobileBar';

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="cs-root">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <MobileBar />
    </div>
  );
}
