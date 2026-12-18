import Link from 'next/link';
import { citiesFor, services, type ServiceKey } from '@/content/locations';
import { ScrollReveal } from '@/components/customer-site/ScrollReveal';

/** Links from a service page to its city pages. */
export function CityLinks({ service }: { service: ServiceKey }) {
  const config = services[service];
  const list = citiesFor(service);
  if (list.length === 0) return null;

  return (
    <section className="cs-block" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <ScrollReveal>
          <div className="sec-head">
            <span className="kicker">Service areas</span>
            <h2>{`${config.shortName} by city`}</h2>
          </div>
        </ScrollReveal>
        <ScrollReveal>
          <div className="areas">
            {list.map((c) => (
              <Link key={c.slug} className="chip" href={`${config.path}/${c.slug}`} style={{ textDecoration: 'none' }}>
                {`${config.shortName} in ${c.name}`}
              </Link>
            ))}
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
