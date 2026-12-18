/**
 * Cities used by the city service pages (/residential/milton and so on).
 *
 * Copy rules match content/site.ts: no em dashes, Canadian spelling,
 * sentence case. Only list neighbourhoods and places we are sure of.
 */

export type City = {
  slug: string;
  name: string;
  /** Region or county, used in the page kicker and structured data. */
  region: string;
  /** Neighbourhoods or communities shown as chips. Can be empty. */
  neighbourhoods: string[];
  /** Nearby city slugs, used for internal links. */
  nearby: string[];
};

export const cities: City[] = [
  {
    slug: 'milton',
    name: 'Milton',
    region: 'Halton Region',
    neighbourhoods: ['Old Milton', 'Hawthorne Village', 'Dempsey', 'Beaty', 'Clarke', 'Coates', 'Harrison', 'Willmott', 'Scott', 'Ford', 'Timberlea'],
    nearby: ['oakville', 'burlington', 'mississauga', 'guelph', 'caledon'],
  },
  {
    slug: 'mississauga',
    name: 'Mississauga',
    region: 'Peel Region',
    neighbourhoods: ['Port Credit', 'Streetsville', 'Meadowvale', 'Erin Mills', 'Churchill Meadows', 'Lisgar', 'Clarkson', 'Cooksville', 'City Centre', 'Malton', 'Mineola'],
    nearby: ['milton', 'oakville', 'brampton', 'etobicoke', 'toronto'],
  },
  {
    slug: 'oakville',
    name: 'Oakville',
    region: 'Halton Region',
    neighbourhoods: ['Old Oakville', 'Kerr Village', 'Bronte', 'Glen Abbey', 'River Oaks', 'Joshua Creek', 'Iroquois Ridge', 'Clearview', 'West Oak Trails', 'Palermo'],
    nearby: ['milton', 'burlington', 'mississauga'],
  },
  {
    slug: 'burlington',
    name: 'Burlington',
    region: 'Halton Region',
    neighbourhoods: ['Downtown Burlington', 'Aldershot', 'Alton Village', 'Millcroft', 'Orchard', 'Headon Forest', 'Tyandaga', 'Roseland', 'Brant Hills'],
    nearby: ['oakville', 'milton', 'hamilton'],
  },
  {
    slug: 'brampton',
    name: 'Brampton',
    region: 'Peel Region',
    neighbourhoods: ['Downtown Brampton', 'Bramalea', 'Springdale', 'Castlemore', 'Mount Pleasant', 'Credit Valley', 'Heart Lake', "Fletcher's Meadow", 'Sandalwood'],
    nearby: ['mississauga', 'caledon', 'vaughan', 'etobicoke'],
  },
  {
    slug: 'toronto',
    name: 'Toronto',
    region: 'City of Toronto',
    neighbourhoods: ['Financial District', 'King West', 'Liberty Village', 'St. Lawrence', 'Yorkville', 'The Annex', 'Leslieville', 'Riverdale', 'The Danforth', 'Yonge and Eglinton', 'High Park', 'The Junction'],
    nearby: ['etobicoke', 'north-york', 'scarborough', 'mississauga'],
  },
  {
    slug: 'caledon',
    name: 'Caledon',
    region: 'Peel Region',
    neighbourhoods: ['Bolton', 'Caledon East', 'Caledon Village', 'Mayfield West', 'Valleywood', 'Inglewood', 'Palgrave', 'Alton', 'Belfountain'],
    nearby: ['brampton', 'orangeville', 'vaughan', 'milton'],
  },
  {
    slug: 'orangeville',
    name: 'Orangeville',
    region: 'Dufferin County',
    neighbourhoods: [],
    nearby: ['caledon', 'brampton', 'guelph'],
  },
  {
    slug: 'guelph',
    name: 'Guelph',
    region: 'Wellington County',
    neighbourhoods: ['Downtown Guelph', 'Old University', 'Exhibition Park', 'Kortright Hills', 'Westminster Woods', 'Hanlon Creek', 'Grange Hill East', 'Two Rivers', 'The Ward'],
    nearby: ['milton', 'cambridge', 'kitchener', 'waterloo'],
  },
  {
    slug: 'vaughan',
    name: 'Vaughan',
    region: 'York Region',
    neighbourhoods: ['Woodbridge', 'Maple', 'Kleinburg', 'Concord', 'Vellore Village', 'Thornhill', 'Vaughan Metropolitan Centre'],
    nearby: ['richmond-hill', 'brampton', 'north-york', 'markham'],
  },
  {
    slug: 'markham',
    name: 'Markham',
    region: 'York Region',
    neighbourhoods: ['Unionville', 'Markham Village', 'Cornell', 'Berczy Village', 'Cathedraltown', 'Milliken', 'Thornhill', 'Downtown Markham'],
    nearby: ['richmond-hill', 'scarborough', 'vaughan', 'pickering'],
  },
  {
    slug: 'richmond-hill',
    name: 'Richmond Hill',
    region: 'York Region',
    neighbourhoods: ['Richmond Hill Centre', 'Oak Ridges', 'Bayview Hill', 'Mill Pond', 'Jefferson', 'Richvale', 'Langstaff'],
    nearby: ['markham', 'vaughan', 'north-york'],
  },
  {
    slug: 'etobicoke',
    name: 'Etobicoke',
    region: 'City of Toronto',
    neighbourhoods: ['Humber Bay Shores', 'Mimico', 'New Toronto', 'Long Branch', 'The Kingsway', 'Islington Village', 'Etobicoke City Centre', 'Rexdale'],
    nearby: ['toronto', 'mississauga', 'north-york'],
  },
  {
    slug: 'north-york',
    name: 'North York',
    region: 'City of Toronto',
    neighbourhoods: ['North York Centre', 'Willowdale', 'Don Mills', 'Bayview Village', 'York Mills', 'Downsview', 'Lawrence Manor', 'Bathurst Manor'],
    nearby: ['toronto', 'vaughan', 'richmond-hill', 'scarborough'],
  },
  {
    slug: 'scarborough',
    name: 'Scarborough',
    region: 'City of Toronto',
    neighbourhoods: ['Scarborough City Centre', 'Agincourt', 'Malvern', 'Guildwood', 'Birch Cliff', 'Cliffside', 'Wexford', 'Highland Creek', 'Golden Mile'],
    nearby: ['markham', 'pickering', 'north-york', 'toronto'],
  },
  {
    slug: 'pickering',
    name: 'Pickering',
    region: 'Durham Region',
    neighbourhoods: ['Pickering City Centre', 'Bay Ridges', 'Amberlea', 'Liverpool', 'Rougemount', 'Duffin Heights', 'Seaton'],
    nearby: ['scarborough', 'markham'],
  },
  {
    slug: 'kitchener',
    name: 'Kitchener',
    region: 'Waterloo Region',
    neighbourhoods: ['Downtown Kitchener', 'Innovation District', 'Belmont Village', 'Doon', 'Huron Park', 'Laurentian Hills'],
    nearby: ['waterloo', 'cambridge', 'guelph'],
  },
  {
    slug: 'waterloo',
    name: 'Waterloo',
    region: 'Waterloo Region',
    neighbourhoods: ['Uptown Waterloo', 'Northdale', 'Beechwood', 'Laurelwood', 'Lakeshore'],
    nearby: ['kitchener', 'cambridge', 'guelph'],
  },
  {
    slug: 'cambridge',
    name: 'Cambridge',
    region: 'Waterloo Region',
    neighbourhoods: ['Galt', 'Preston', 'Hespeler', 'Blair'],
    nearby: ['kitchener', 'guelph', 'hamilton'],
  },
  {
    slug: 'hamilton',
    name: 'Hamilton',
    region: 'City of Hamilton',
    neighbourhoods: ['Downtown Hamilton', 'James Street North', 'Stoney Creek', 'Ancaster', 'Dundas', 'Waterdown', 'Hamilton Mountain'],
    nearby: ['burlington', 'cambridge', 'oakville'],
  },
  {
    slug: 'barrie',
    name: 'Barrie',
    region: 'Simcoe County',
    neighbourhoods: ['Downtown Barrie', 'Allandale', 'Painswick', 'Park Place'],
    nearby: ['vaughan', 'caledon', 'orangeville'],
  },
];

export const cityBySlug = (slug: string) => cities.find((c) => c.slug === slug);
