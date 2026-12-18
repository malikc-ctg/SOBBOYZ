import type { Metadata } from 'next';
import { cityServiceParams } from '@/content/locations';
import { buildCityServiceMetadata } from '@/lib/city-seo';
import { CityServicePage } from '@/components/customer-site/CityServicePage';

export const dynamicParams = false;

export function generateStaticParams() {
  return cityServiceParams('construction');
}

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  return buildCityServiceMetadata('construction', params.city);
}

export default function Page({ params }: { params: { city: string } }) {
  return <CityServicePage service="construction" citySlug={params.city} />;
}
