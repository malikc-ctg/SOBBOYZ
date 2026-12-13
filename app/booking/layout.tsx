import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Book a Clean | Sea of Blue',
  robots: {
    index: false,
    follow: true,
  },
};

export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
