export type BlogBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul' | 'ol'; items: { label?: string; text: string }[] };

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  relatedService: {
    href: string;
    label: string;
  };
  cta: {
    heading: string;
    text: string;
    href: string;
    label: string;
  };
  body: BlogBlock[];
};

export const posts: BlogPost[] = [
  {
    slug: 'post-construction-cleaning-phases-gta',
    title: 'Post-Construction Cleaning Phases Explained: Rough, Pre-Final and Final Clean',
    description:
      'What each post-construction cleaning phase covers, when to book it, and how GTA contractors can plan cleaning around handover.',
    date: '2026-12-12',
    relatedService: { href: '/construction', label: 'See our construction cleaning services' },
    cta: {
      heading: 'Have a project coming up?',
      text: 'Send us the project details and we will reply with a bid.',
      href: '/construction#cform',
      label: 'Request a bid',
    },
    body: [
      {
        type: 'p',
        text: 'A job site goes through more than one clean before handover. Most problems at the final walkthrough come from treating cleaning as one job at the end instead of a few jobs timed to the trades.',
      },
      {
        type: 'p',
        text: 'Here is what each phase covers, when it makes sense to book it, and what to ask a cleaning company before you add them to a project.',
      },
      { type: 'h2', text: 'The four phases' },
      { type: 'h3', text: '1. Daily construction clean' },
      {
        type: 'p',
        text: 'This runs while trades are still working. The goal is a site that stays safe and ready for inspection: debris cleared from walkways, garbage moved to the bin, and floors kept clear so materials and people can move.',
      },
      {
        type: 'p',
        text: 'It suits longer projects, occupied buildings and sites where the owner or inspectors visit often.',
      },
      { type: 'h3', text: '2. Rough clean' },
      {
        type: 'p',
        text: 'The rough clean happens after the major trades finish, usually once drywall is up and taped. It covers:',
      },
      {
        type: 'ul',
        items: [
          { text: 'Removing construction debris and leftover materials' },
          { text: 'Sweeping and vacuuming drywall dust from floors, sills and ledges' },
          { text: 'Clearing dust from surfaces so finishing trades start on a clean space' },
        ],
      },
      {
        type: 'p',
        text: 'Dust left at this stage settles into paint, flooring and millwork later, so it is cheaper to remove now.',
      },
      { type: 'h3', text: '3. Pre-final clean' },
      {
        type: 'p',
        text: 'This comes after the finishing trades: painters, flooring, millwork and fixtures. It covers:',
      },
      {
        type: 'ul',
        items: [
          { text: 'Paint splatter on floors, glass and frames' },
          { text: 'Adhesive and caulking residue' },
          { text: 'Dust on newly installed fixtures, cabinets and trim' },
          { text: 'Stickers and protective film where they are ready to come off' },
        ],
      },
      { type: 'h3', text: '4. Final turnover clean' },
      {
        type: 'p',
        text: 'The final clean takes the space to occupancy and handover standard. It is the detailed one: inside and outside cabinets and drawers, fixtures, interior glass, vents, baseboards, door frames and floors.',
      },
      {
        type: 'p',
        text: 'Window and fixture detailing can be added to any phase if the schedule needs it earlier.',
      },
      { type: 'h2', text: 'Do you need all four?' },
      {
        type: 'p',
        text: 'No. Many contractors already have a labourer or their own crew handle daily and rough cleans, then bring in a cleaning company for the final. Others book every phase on retail rollouts or medical fit-outs, where the owner expects a clean site at every visit.',
      },
      { type: 'p', text: 'A simple way to decide:' },
      {
        type: 'ul',
        items: [
          { label: 'Short renovation:', text: 'rough clean and final turnover clean' },
          { label: 'Retail fit-out or restaurant:', text: 'pre-final and final, often on a tight opening date' },
          { label: 'Medical or dental clinic:', text: 'every phase, since dust control matters before equipment goes in' },
          { label: 'Condo or multi-unit project:', text: 'final turnover clean per unit, scheduled floor by floor' },
        ],
      },
      { type: 'h2', text: 'How to plan cleaning around handover' },
      {
        type: 'ol',
        items: [
          {
            label: 'Book the final before the last trades finish.',
            text: 'Cleaners need the space after the last trade leaves and before the walkthrough. If those dates move, the cleaning date has to move with them.',
          },
          {
            label: 'Share the drawings or ITB early.',
            text: 'Square footage, finishes and the number of fixtures change how long a clean takes.',
          },
          {
            label: 'Agree on what is out of scope.',
            text: 'Exterior windows above the ground floor, ductwork and heavy debris removal are often priced separately. Get the exclusions in writing before work starts.',
          },
          {
            label: 'Plan for deficiencies.',
            text: 'Ask how missed items get reported and how fast they are fixed. A written process with photos avoids arguments at handover.',
          },
        ],
      },
      { type: 'h2', text: 'What to ask a cleaning company before you hire them' },
      {
        type: 'p',
        text: 'General contractors usually need vendor documents before anyone sets foot on site. Ask for:',
      },
      {
        type: 'ul',
        items: [
          { text: 'A certificate of insurance naming you as additional insured' },
          { text: 'A WSIB clearance certificate' },
          { text: 'A written health and safety policy' },
          { text: 'Who supervises the crew on site, and who your single point of contact is' },
          { text: 'Whether they work after hours or around trades' },
        ],
      },
      {
        type: 'p',
        text: "If a company can't send these quickly, that tells you how the rest of the project will go.",
      },
      { type: 'h2', text: 'How we handle construction cleaning' },
      {
        type: 'p',
        text: 'Sea of Blue cleans retail fit-outs, restaurants, fitness centres, medical and dental clinics, offices, condominiums and renovations across the GTA and Golden Horseshoe. You can book one phase or all four.',
      },
      {
        type: 'p',
        text: 'A field supervisor runs every project and photographs every phase. If something is missed, send it to us in writing with photos within 24 hours, and we verify and fix anything in scope. We carry $5M liability coverage, are WSIB registered, and send a COI naming you as additional insured for each project.',
      },
      {
        type: 'p',
        text: 'Pricing depends on the phase, the size of the space and the scope, so we quote each project with exclusions stated up front.',
      },
    ],
  },
];

export function sortedPosts(): BlogPost[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date));
}

export function postBySlug(slug: string): BlogPost | undefined {
  return posts.find((p) => p.slug === slug);
}

export function formatPostDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
