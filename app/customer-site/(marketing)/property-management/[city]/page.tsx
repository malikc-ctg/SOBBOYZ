import type { Metadata } from 'next';
import { cityServiceParams } from '@/content/locations';
import { buildCityServiceMetadata } from '@/lib/city-seo';
import { CityServicePage } from '@/components/customer-site/CityServicePage';

export const dynamicParams = false;

export function generateStaticParams() {
  return cityServiceParams('property-management');
}

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  return buildCityServiceMetadata('property-management', params.city);
}

export default function Page({ params }: { params: { city: string } }) {
  return <CityServicePage service="property-management" citySlug={params.city} />;
}
