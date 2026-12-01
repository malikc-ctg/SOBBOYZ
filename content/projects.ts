import { show } from './flags';

export type ProjectStatus = 'completed' | 'in_progress' | 'upcoming';
export type ProjectSector = 'construction' | 'property_management' | 'commercial';

export interface Project {
  slug: string;
  title: string;
  location: string;
  client: string;
  gc?: string;
  sector: ProjectSector;
  services: string[];
  sqft?: number;
  status: ProjectStatus;
  /** Set false to keep an entry out of the site entirely. */
  published: boolean;
  /** [CONFIRM] permission to name the client and GC publicly. */
  confirmed: boolean;
  /** One-line summary used on cards. */
  summary: string;
  beforeImage: string;
  afterImage: string;
  alt: string;
}

const img = (slug: string) => ({
  beforeImage: `/images/projects/${slug}-before.jpg`,
  afterImage: `/images/projects/${slug}-after.jpg`,
});

export const projects: Project[] = [
  {
    slug: 'tim-hortons-1-richmond',
    title: 'Tim Hortons',
    location: '1 Richmond St, downtown Toronto',
    client: 'Tim Hortons',
    gc: 'Crudo Canada',
    sector: 'construction',
    services: ['Full post-construction clean'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Full post-construction clean for Crudo Canada.',
    ...img('tim-hortons-1-richmond'),
    alt: 'Tim Hortons restaurant at 1 Richmond St, Toronto, after the post-construction clean',
  },
  {
    slug: 'splitsville-pickering',
    title: 'Splitsville',
    location: 'Pickering City Centre',
    client: 'Splitsville',
    gc: 'Terco Construction',
    sector: 'construction',
    services: ['Rough clean', 'Final clean'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Rough and final post-construction clean for Terco Construction. Bowling lanes excluded.',
    ...img('splitsville-pickering'),
    alt: 'Splitsville entertainment centre at Pickering City Centre after the final clean',
  },
  {
    slug: 'anytime-fitness-gerrard',
    title: 'Anytime Fitness',
    location: 'Gerrard St, Toronto',
    client: 'Anytime Fitness',
    gc: 'Apex Edge Builders',
    sector: 'construction',
    services: ['Full post-construction clean'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Full post-construction clean for Apex Edge Builders.',
    ...img('anytime-fitness-gerrard'),
    alt: 'Anytime Fitness gym on Gerrard St, Toronto, after the post-construction clean',
  },
  {
    slug: 'canna-cabana',
    title: 'Canna Cabana',
    location: 'Two new stores',
    client: 'Canna Cabana',
    gc: 'Krown Retail Construction',
    sector: 'construction',
    services: ['Post-construction clean'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Post-construction cleans at two new stores for Krown Retail Construction.',
    ...img('canna-cabana'),
    alt: 'New Canna Cabana retail store after the post-construction clean',
  },
  {
    slug: 'jdt-home-renovation',
    title: 'Home renovation',
    location: 'GTA',
    client: 'Private homeowner',
    gc: 'JDT Construction',
    sector: 'construction',
    services: ['Full post-construction clean'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Full post-construction clean for JDT Construction.',
    ...img('jdt-home-renovation'),
    alt: 'Renovated home interior after the post-construction clean',
  },
  {
    slug: 'king-city-church',
    title: 'Church property',
    location: 'King City area',
    client: 'Private owner',
    sector: 'commercial',
    services: ['Full interior deep clean', 'Window cleaning'],
    status: 'completed',
    published: true,
    confirmed: false,
    summary: 'Full interior deep clean and windows for a private owner.',
    ...img('king-city-church'),
    alt: 'Church interior in the King City area after a full deep clean',
  },
  {
    slug: 'celeste-condominiums',
    title: 'Celeste Condominiums',
    location: 'George St, Toronto',
    client: 'Celeste Condominiums',
    gc: 'Alterra',
    sector: 'property_management',
    services: ['Post-construction clean', 'Ongoing janitorial support'],
    status: 'in_progress',
    published: true,
    confirmed: false,
    summary: 'Post-construction clean plus ongoing janitorial support for Alterra.',
    ...img('celeste-condominiums'),
    alt: 'Celeste Condominiums on George St, Toronto',
  },
  {
    slug: 'pok-pok-office',
    title: 'Pok Pok office fit-out',
    location: 'George St, Toronto',
    client: 'Pok Pok',
    gc: 'Starna Build Group',
    sector: 'construction',
    services: ['Post-construction clean'],
    status: 'in_progress',
    published: true,
    confirmed: false,
    summary: 'Office fit-out cleaning for Starna Build Group.',
    ...img('pok-pok-office'),
    alt: 'Pok Pok office fit-out on George St, Toronto',
  },
  // Upcoming. Do not publish yet.
  // {
  //   slug: 'walmart-stouffville', title: 'Walmart', location: 'Stouffville', client: 'Walmart',
  //   sector: 'construction', services: [], status: 'upcoming', published: false, confirmed: false,
  //   summary: '', ...img('walmart-stouffville'), alt: '',
  // },
  // {
  //   slug: 'lululemon-eaton-centre', title: 'Lululemon', location: 'Eaton Centre, Toronto', client: 'Lululemon',
  //   sector: 'construction', services: [], status: 'upcoming', published: false, confirmed: false,
  //   summary: '', ...img('lululemon-eaton-centre'), alt: '',
  // },
];

export const sectorLabel: Record<ProjectSector, string> = {
  construction: 'Construction',
  property_management: 'Property management',
  commercial: 'Commercial',
};

export const statusLabel: Record<ProjectStatus, string> = {
  completed: 'Completed',
  in_progress: 'In progress',
  upcoming: 'Upcoming',
};

/** Projects that may be rendered: published, not upcoming, and approved. */
export const visibleProjects = () =>
  projects.filter((p) => p.published && p.status !== 'upcoming' && show(p.confirmed));

export const projectBySlug = (slug: string) => visibleProjects().find((p) => p.slug === slug);

/** Card label line, for example "For Crudo Canada · In progress". */
export const projectCat = (p: Project) =>
  [p.location, p.status === 'in_progress' ? statusLabel.in_progress : null].filter(Boolean).join(' · ');
