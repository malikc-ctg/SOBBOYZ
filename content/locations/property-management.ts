import type { CityServiceContent } from './types';

/** Condo and property management cleaning city pages: /property-management/[city]. */
export const propertyManagementCities: Record<string, CityServiceContent> = {
  toronto: {
    intro:
      'We already look after three buildings on George Street in downtown Toronto. We handle common areas, porter and superintendent services and unit turnovers for condo, rental and commercial buildings across the city.',
    localHeading: 'Property management cleaning in Toronto',
    local: [
      {
        label: 'Older rental buildings:',
        text: 'Many Toronto rentals are older walk-ups and mid-rises with narrow stairwells, older flooring and heavy daily use. We set a schedule per floor and add strip and wax where the floors need it.',
      },
      {
        label: 'Condo towers:',
        text: 'Condo lobbies, elevators, amenity rooms and garbage rooms need daily attention. Day and night porters keep them in shape between scheduled cleans.',
      },
      {
        label: 'Mixed buildings:',
        text: 'Downtown buildings often have retail at street level and offices or units above. Each part gets its own scope and schedule in one proposal.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo and rental buildings in downtown Toronto?',
        a: 'Yes. We clean two buildings on George Street every day and a third twice a week, including its windows and parking lot, and we take on condo, rental and commercial buildings across Toronto.',
      },
      {
        q: 'Do you provide porters in Toronto?',
        a: 'Yes. Day and night porters handle lobbies, garbage rooms, spills and resident traffic between scheduled cleans.',
      },
    ],
  },

  mississauga: {
    intro:
      'We clean condo, rental and commercial buildings across Mississauga, from the towers at City Centre and Port Credit to rental buildings in Cooksville and Malton. Common areas, porters, superintendent services and turnovers, with one proposal per building.',
    localHeading: 'Property management cleaning in Mississauga',
    local: [
      {
        label: 'City Centre condo towers:',
        text: 'Towers around Square One have large lobbies, gyms, party rooms and guest suites. We scope each amenity on its own schedule.',
      },
      {
        label: 'Older rental buildings:',
        text: 'Rental buildings in Cooksville and along Hurontario are often older and see heavy use. Turnovers, heavy clean-outs and floor care are written into the program.',
      },
      {
        label: 'Commercial and plaza properties:',
        text: 'For owners of plazas and office buildings, we clean common areas, washrooms and parking areas on a set schedule.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo amenity rooms in Mississauga?',
        a: 'Yes. Gyms, party rooms, guest suites and pool areas are written into the scope with their own frequency.',
      },
      {
        q: 'Do you provide a COI for each building?',
        a: 'Yes, naming the property manager or owner as required.',
      },
    ],
  },

  brampton: {
    intro:
      'We clean condo, rental and commercial buildings across Brampton, from downtown towers to townhouse complexes and plazas. Common areas, porters, superintendent services and turnovers, with a written scope for each property.',
    localHeading: 'Property management cleaning in Brampton',
    local: [
      {
        label: 'Townhouse complexes:',
        text: 'Brampton has a lot of condo townhouse complexes with shared entrances, mailrooms and garbage areas. We clean the shared spaces on a set schedule.',
      },
      {
        label: 'Rental turnovers:',
        text: 'Unit turnovers, end-of-tenancy cleans and heavy clean-outs get units ready for the next tenant.',
      },
      {
        label: 'Plazas:',
        text: 'Plaza owners need common washrooms, hallways and parking areas kept clean for every tenant.',
      },
    ],
    faq: [
      {
        q: 'Do you clean townhouse complexes in Brampton?',
        a: 'Yes. We clean shared entrances, mailrooms, garbage areas and other common spaces on a set schedule.',
      },
      {
        q: 'Do you do heavy clean-outs?',
        a: 'Yes. We clear, clean and reset units that need more than a standard clean, including hoarding situations.',
      },
    ],
  },

  vaughan: {
    intro:
      'We clean condo, rental and commercial buildings across Vaughan, from the new towers at the Vaughan Metropolitan Centre to buildings in Woodbridge and Thornhill. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Vaughan',
    local: [
      {
        label: 'New VMC towers:',
        text: 'New buildings come with new finishes and a lot of glass. We pick products for each surface at the walkthrough so finishes stay new.',
      },
      {
        label: 'Post-construction to ongoing:',
        text: 'For newly registered buildings, we can do the post-construction clean and then take over ongoing common area cleaning, so the board has one vendor from day one.',
      },
      {
        label: 'Office and industrial properties:',
        text: 'Owners of office and industrial buildings in Concord need lobbies, washrooms and common corridors cleaned on a schedule.',
      },
    ],
    faq: [
      {
        q: 'Can you clean a new condo building from construction to ongoing?',
        a: 'Yes. We do the post-construction clean and then take over common area cleaning and porter work if the board or manager wants one vendor.',
      },
      {
        q: 'How do you check the work?',
        a: 'Every recurring account gets scheduled inspections and unannounced spot checks.',
      },
    ],
  },

  markham: {
    intro:
      'We clean condo, rental and commercial buildings across Markham, from Downtown Markham towers to townhouse complexes and office buildings along Highway 7. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Markham',
    local: [
      {
        label: 'Downtown Markham condos:',
        text: 'Newer towers in Downtown Markham have busy lobbies, amenity floors and parcel rooms. Porters keep them clean between scheduled visits.',
      },
      {
        label: 'Townhouse complexes:',
        text: 'Condo townhouse communities need shared spaces and garbage areas kept up on a schedule.',
      },
      {
        label: 'Office buildings:',
        text: 'Multi-tenant office buildings along Highway 7 need lobbies, corridors and shared washrooms cleaned daily.',
      },
    ],
    faq: [
      {
        q: 'Do you clean multi-tenant office buildings in Markham?',
        a: 'Yes. We clean lobbies, corridors and shared washrooms for building owners and managers, with one written scope per building.',
      },
      {
        q: 'What if a cleaner is sick?',
        a: "If a cleaner is out, a trained replacement covers the visit. If we can't cover it, we tell you and reschedule, and you aren't billed for the missed visit.",
      },
    ],
  },

  'richmond-hill': {
    intro:
      'We clean condo, rental and commercial buildings across Richmond Hill, from towers near Yonge and Highway 7 to buildings in Oak Ridges and Bayview Hill. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Richmond Hill',
    local: [
      {
        label: 'Yonge corridor condos:',
        text: 'Towers near Richmond Hill Centre have busy lobbies and amenity spaces. We set a daily and weekly scope for each area.',
      },
      {
        label: 'Medical and office buildings:',
        text: 'Richmond Hill has many medical and professional buildings. Shared corridors, elevators and washrooms are cleaned to a written schedule.',
      },
      {
        label: 'Floor care:',
        text: 'Strip and wax and carpet cleaning for corridors and lobbies, as part of the program or as a one-time job.',
      },
    ],
    faq: [
      {
        q: 'Do you clean medical office buildings in Richmond Hill?',
        a: 'Yes. We clean shared corridors, elevators and washrooms in medical and professional buildings.',
      },
      {
        q: 'Can you take over from our current vendor?',
        a: 'Yes. We walk the building, match or improve the current scope, and set a start date.',
      },
    ],
  },

  etobicoke: {
    intro:
      'We clean condo, rental and commercial buildings across Etobicoke, from the towers at Humber Bay Shores to rental buildings in Mimico and Rexdale. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Etobicoke',
    local: [
      {
        label: 'Waterfront condos:',
        text: 'Humber Bay Shores towers have large lobbies, amenity floors and heavy elevator traffic. Day porters keep them clean between scheduled cleans.',
      },
      {
        label: 'Older rentals:',
        text: 'Rental buildings in Mimico, New Toronto and Rexdale often need turnovers, heavy clean-outs and floor care alongside common area cleaning.',
      },
      {
        label: 'Plazas and office buildings:',
        text: 'Owners of plazas along the Queensway and office buildings near Kipling get one written scope per property.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo buildings at Humber Bay Shores?',
        a: 'Yes. We clean common areas and provide porters for condo buildings in Humber Bay Shores and across Etobicoke.',
      },
      {
        q: 'Do you clean units between tenants?',
        a: 'Yes. Turnovers and end-of-tenancy cleans get units ready for the next tenant.',
      },
    ],
  },

  'north-york': {
    intro:
      'We clean condo, rental and commercial buildings across North York, from towers on Yonge Street and Sheppard to rental buildings in Downsview and office buildings in Don Mills. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in North York',
    local: [
      {
        label: 'Yonge and Sheppard towers:',
        text: 'Condo towers along Yonge Street have busy lobbies, parcel rooms and amenity floors. We set daily and weekly tasks for each.',
      },
      {
        label: 'Rental buildings:',
        text: 'Older rental buildings across North York need common areas, turnovers and floor care on a steady schedule.',
      },
      {
        label: 'Office buildings:',
        text: 'Office buildings in Don Mills and at Consumers Road need lobbies, corridors and shared washrooms cleaned daily.',
      },
    ],
    faq: [
      {
        q: 'Do you provide superintendent services in North York?',
        a: 'Yes. We provide building superintendent services along with common area cleaning and porters.',
      },
      {
        q: 'How do you supervise recurring cleaning?',
        a: 'Scheduled inspections and unannounced spot checks.',
      },
    ],
  },

  scarborough: {
    intro:
      'We clean condo, rental and commercial buildings across Scarborough, from towers near Scarborough City Centre to rental buildings and townhouse complexes across the east end. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Scarborough',
    local: [
      {
        label: 'Rental towers:',
        text: 'Scarborough has many older rental towers with heavy daily use. We clean lobbies, stairwells, laundry rooms and garbage rooms on a set schedule.',
      },
      {
        label: 'Turnovers and clean-outs:',
        text: 'Unit turnovers and heavy clean-outs get units ready for the next tenant.',
      },
      {
        label: 'Plazas:',
        text: 'Plaza owners in Agincourt and along Sheppard need shared washrooms, hallways and parking areas kept clean.',
      },
    ],
    faq: [
      {
        q: 'Do you clean laundry rooms and garbage rooms?',
        a: 'Yes. Laundry rooms, garbage rooms and chutes are written into the common area scope with their own frequency.',
      },
      {
        q: 'Do you cover all of Scarborough?',
        a: 'Yes. We take on buildings across Scarborough.',
      },
    ],
  },

  oakville: {
    intro:
      'We clean condo, rental and commercial buildings across Oakville, from downtown and Bronte condos to office buildings along the QEW. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Oakville',
    local: [
      {
        label: 'Lakeside condos:',
        text: 'Condo buildings in downtown Oakville and Bronte often have higher-end finishes in their lobbies and amenity rooms. We note each finish at the walkthrough and clean it with the right products.',
      },
      {
        label: 'Office buildings:',
        text: 'Multi-tenant office buildings along the QEW need lobbies, corridors and shared washrooms cleaned daily.',
      },
      {
        label: 'Floor care:',
        text: 'Strip and wax and carpet cleaning for corridors and lobbies, on a schedule or as a one-time job.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo buildings in Oakville?',
        a: 'Yes. We clean common areas and amenity rooms and provide porters for condo buildings across Oakville.',
      },
      {
        q: 'Do you name the owner on the COI?',
        a: 'Yes, naming the property manager or owner as required.',
      },
    ],
  },

  burlington: {
    intro:
      'We clean condo, rental and commercial buildings across Burlington, from downtown condos by the lake to office buildings along the North Service Road. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Burlington',
    local: [
      {
        label: 'Downtown condos:',
        text: 'Condo buildings near Brant Street and Lakeshore Road have lobbies, amenity rooms and garbage rooms that need a daily and weekly schedule.',
      },
      {
        label: 'Rental buildings:',
        text: 'Rental buildings need common areas cleaned plus turnovers and floor care between tenants.',
      },
      {
        label: 'Office buildings:',
        text: 'Multi-tenant office buildings along the North Service Road and Harvester Road need shared spaces cleaned daily.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo common areas in Burlington?',
        a: 'Yes. Lobbies, hallways, elevators, stairwells, amenity rooms and washrooms, on a set schedule.',
      },
      {
        q: 'Do you do post-renovation cleans in units?',
        a: 'Yes. We clean after unit or common area work, and do strip and wax and carpet cleaning.',
      },
    ],
  },

  milton: {
    intro:
      'Sea of Blue is based in Milton. We clean condo, townhouse and commercial properties across Milton, with common areas, porters, superintendent services and turnovers, all in one written scope per property.',
    localHeading: 'Property management cleaning in Milton',
    local: [
      {
        label: 'Newer condo buildings:',
        text: 'Milton has a growing number of mid-rise condo buildings. We clean lobbies, corridors, amenity rooms and garbage rooms on a set schedule.',
      },
      {
        label: 'Townhouse complexes:',
        text: 'Condo townhouse communities need shared spaces kept clean and units turned over between owners or tenants.',
      },
      {
        label: 'Plazas and commercial properties:',
        text: 'Plaza owners need common washrooms, corridors and parking areas kept clean for every tenant.',
      },
    ],
    faq: [
      {
        q: 'Are you based in Milton?',
        a: 'Yes. Sea of Blue is based in Milton, so Milton buildings are the shortest drive for our crews and supervisors.',
      },
      {
        q: 'Do you do inspections?',
        a: 'Yes. Every recurring account gets scheduled inspections and unannounced spot checks.',
      },
    ],
  },

  pickering: {
    intro:
      'We clean condo, rental and commercial buildings across Pickering, from new towers near Pickering City Centre to townhouse communities in Seaton and Duffin Heights. Common areas, porters, superintendent services and turnovers.',
    localHeading: 'Property management cleaning in Pickering',
    local: [
      {
        label: 'New City Centre towers:',
        text: 'New condo buildings near Pickering City Centre have new finishes and busy amenity floors. We set a daily and weekly scope for each area.',
      },
      {
        label: 'Townhouse communities:',
        text: 'Newer communities in Seaton and Duffin Heights have shared spaces and garbage areas that need regular cleaning.',
      },
      {
        label: 'Commercial properties:',
        text: 'Plaza and office owners along Brock Road and Kingston Road need shared spaces kept clean.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo buildings in Pickering?',
        a: 'Yes. We clean common areas and amenity rooms and provide porters for condo buildings across Pickering.',
      },
      {
        q: 'Can you clean a new building after construction and then keep it?',
        a: 'Yes. We do the post-construction clean and then take over common area cleaning if the board or manager wants one vendor.',
      },
    ],
  },
};
