import type { Metadata } from 'next';
import { cityServiceParams } from '@/content/locations';
import { buildCityServiceMetadata } from '@/lib/city-seo';
import { CityServicePage } from '@/components/customer-site/CityServicePage';

export const dynamicParams = false;

export function generateStaticParams() {
  return cityServiceParams('residential');
}

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  return buildCityServiceMetadata('residential', params.city);
}

export default function Page({ params }: { params: { city: string } }) {
  return <CityServicePage service="residential" citySlug={params.city} />;
}
