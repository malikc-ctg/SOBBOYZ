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
  {
    slug: 'office-cleaning-milton-halton',
    title: 'Office Cleaning in Milton and Halton: How to Set the Right Schedule and Scope',
    description:
      'How often an office in Milton, Oakville, Burlington or Halton Hills should be cleaned, what a written cleaning scope should list, and what to ask a cleaning company before you sign.',
    date: '2026-12-18',
    relatedService: { href: '/commercial', label: 'See our commercial cleaning services' },
    cta: {
      heading: 'Want a cleaning plan for your office?',
      text: 'Book a walkthrough and we will send a written scope with per-visit pricing.',
      href: '/commercial#cform',
      label: 'Book a walkthrough',
    },
    body: [
      {
        type: 'p',
        text: 'Most office cleaning complaints are not about effort. They come from a scope nobody wrote down and a schedule that does not match how the office is actually used.',
      },
      {
        type: 'p',
        text: 'This guide covers how often an office in Milton or elsewhere in Halton should be cleaned, what the written scope should list, and what to ask a cleaning company before you sign anything.',
      },
      { type: 'h2', text: 'How often should your office be cleaned?' },
      {
        type: 'p',
        text: 'There is no single right answer. Frequency depends on how many people use the space each day, whether clients visit, and how quickly the washrooms and kitchen get used up. These are the schedules we see work most often:',
      },
      {
        type: 'ul',
        items: [
          { label: 'Small professional office:', text: 'Law, accounting, insurance or real estate offices with a handful of staff usually do well with a weekly or bi-weekly clean.' },
          { label: 'Office with daily client traffic:', text: 'Reception areas, meeting rooms and washrooms that clients see every day usually need cleaning several times a week.' },
          { label: 'Clinics and busy shared offices:', text: 'Exam rooms, waiting areas and shared washrooms are usually cleaned nightly.' },
          { label: 'Office space beside a warehouse:', text: 'Many businesses in Milton have offices attached to industrial units. The office side is often cleaned weekly, with washrooms and lunch rooms done more often.' },
        ],
      },
      {
        type: 'p',
        text: 'A good test: if the washrooms or kitchen look used by midweek, the schedule is too thin for that part of the office. You can raise the frequency for those rooms without paying to clean every desk more often.',
      },
      { type: 'h2', text: 'What a written cleaning scope should list' },
      {
        type: 'p',
        text: 'The scope is the document that settles every "I thought that was included" conversation. It should name each area and what gets done there on each visit.',
      },
      {
        type: 'ul',
        items: [
          { label: 'Work areas:', text: 'Clear desk surfaces, shared tables, door handles, light switches and other high-touch points.' },
          { label: 'Washrooms:', text: 'Toilets, sinks, mirrors, partitions, floors and restocking of paper and soap.' },
          { label: 'Kitchen or lunch room:', text: 'Counters, sink, table tops, outside of appliances and the microwave.' },
          { label: 'Floors:', text: 'Vacuuming carpet and mopping hard floors in every listed room.' },
          { label: 'Garbage and recycling:', text: 'Emptied, relined and taken to the building bin or the spot you choose.' },
        ],
      },
      {
        type: 'p',
        text: 'Then list the periodic work separately, with how often it happens: baseboards, vents, interior glass, carpet cleaning, strip and wax on hard floors and window cleaning. Periodic work is where most surprise invoices come from, so it should be priced in the proposal, not added later.',
      },
      { type: 'h2', text: 'After hours or during the day?' },
      {
        type: 'p',
        text: 'Most offices are cleaned after closing so nobody works around a vacuum. That means sorting out access before the first visit: keys or fobs, the alarm code, which doors to lock and where to leave anything the crew finds.',
      },
      {
        type: 'p',
        text: 'If your office is in a multi-tenant building in Oakville or Burlington, check the building rules first. Many property managers limit after-hours access and ask every vendor for a certificate of insurance naming the landlord before they start.',
      },
      { type: 'h2', text: 'What to ask a cleaning company before you sign' },
      {
        type: 'ol',
        items: [
          { label: 'Who checks the work?', text: 'Ask how quality is checked between visits, not only how the crew is trained.' },
          { label: 'What happens when a cleaner is out?', text: 'You want a clear answer on cover, and on whether you pay for a visit that does not happen.' },
          { label: 'How do I report a missed item?', text: 'Ask for the process and the time limit, so a miss gets fixed instead of argued about.' },
          { label: 'Are you insured and WSIB registered?', text: 'Ask for the certificate of insurance and WSIB clearance before the first visit, not after.' },
          { label: 'Is the price per visit, with the scope written out?', text: 'A price without a written scope leaves both sides guessing about what was paid for.' },
        ],
      },
      { type: 'h2', text: 'How pricing usually works' },
      {
        type: 'p',
        text: 'Office cleaning is priced per visit. The price depends on the size of the space, the number of washrooms, how often you want it cleaned, the floor types and any periodic work you add. That is why a walkthrough comes before the number. A price given over the phone often changes once someone sees the space.',
      },
      { type: 'h2', text: 'How we handle office cleaning' },
      {
        type: 'p',
        text: 'Sea of Blue is based in Milton and cleans offices, stores and clinics across Milton, Oakville, Burlington, Halton Hills and the rest of the GTA. Offices can be cleaned nightly, several times a week, weekly or bi-weekly, with supplies restocked.',
      },
      {
        type: 'p',
        text: 'We start with a walkthrough of about 30 minutes, then send one written proposal with the scope of work and per-visit pricing. After that, the work is checked through scheduled inspections, and issues can be reported to us by text.',
      },
      {
        type: 'p',
        text: "If a cleaner is out, a trained replacement covers the visit. If we can't cover it, we tell you and reschedule, and you aren't billed for the missed visit. Report any in-scope deficiency in writing with photos within 24 hours. We verify it and correct it.",
      },
      {
        type: 'p',
        text: 'We carry $5M commercial general liability, are WSIB registered, and issue a certificate of insurance for your building, naming you or the owner as additional insured on request.',
      },
    ],
  },
  {
    slug: 'condo-common-area-cleaning-schedule',
    title: 'Condo Common Area Cleaning: A Schedule for Property Managers',
    description:
      'What to clean daily, weekly and monthly in condo and rental common areas, how porters fit in, and what to ask a cleaning vendor, from a GTA cleaning company.',
    date: '2026-12-20',
    relatedService: { href: '/property-management', label: 'See our property management services' },
    cta: {
      heading: 'Want a written cleaning scope for your building?',
      text: 'Book a walkthrough and we will send a scope and price for each building.',
      href: '/property-management#cform',
      label: 'Book a walkthrough',
    },
    body: [
      {
        type: 'p',
        text: 'Most complaints a property manager gets about cleaning come down to one thing: nobody wrote down what gets cleaned, where and how often. Residents notice the lobby glass and the garbage room first. Boards notice when the same complaint comes back every month. A common area schedule fixes both, because it turns "the building looks dirty" into a list you can check.',
      },
      {
        type: 'p',
        text: 'This guide is for property managers and condo boards in Toronto, Mississauga, Milton and the rest of the GTA. The frequencies below are a common starting point for a mid-size residential building. Adjust them for your unit count, traffic and amenities.',
      },
      { type: 'h2', text: 'Daily tasks' },
      {
        type: 'ul',
        items: [
          { label: 'Lobby and vestibule:', text: 'Entrance glass, door handles, intercom panel, mailbox fronts and floors. This is the first thing residents and visitors see.' },
          { label: 'Elevators:', text: 'Buttons, handrails, mirrors, walls and the floor of each cab, plus the landing in front of each elevator on the ground floor.' },
          { label: 'Garbage rooms and chute rooms:', text: 'Floors swept and mopped, spills cleaned, bins lined up and the room left odour-free.' },
          { label: 'Parcel and mail rooms:', text: 'Floors and counters cleared and wiped. These rooms get heavy traffic now that most residents get deliveries.' },
        ],
      },
      { type: 'h2', text: 'Weekly tasks' },
      {
        type: 'ul',
        items: [
          { label: 'Corridors:', text: 'Vacuum carpets, spot-clean walls near doors and wipe light switches and fire door handles on every floor.' },
          { label: 'Stairwells:', text: 'Sweep and mop landings, wipe handrails and remove anything left behind.' },
          { label: 'Amenity rooms:', text: 'Gym equipment wiped down, party room and lounge cleaned, and washrooms cleaned and restocked. Busy gyms often need this more than once a week.' },
          { label: 'Laundry rooms:', text: 'Machine fronts, folding counters, sinks and floors.' },
        ],
      },
      { type: 'h2', text: 'Monthly and periodic work' },
      {
        type: 'p',
        text: 'Periodic work is where most surprise invoices come from, so it should be priced in the proposal with its frequency, not added later.',
      },
      {
        type: 'ul',
        items: [
          { label: 'Carpet cleaning:', text: 'Corridor carpets, usually on a set rotation by floor.' },
          { label: 'Strip and wax:', text: 'Hard floors in the lobby, service areas and garbage rooms.' },
          { label: 'High dusting:', text: 'Vents, light fixtures, ledges and sprinkler heads in common areas.' },
          { label: 'Interior glass:', text: 'Full cleaning of lobby and amenity glass beyond the daily touch-ups.' },
          { label: 'Parking garage entrances:', text: 'Vestibules, P-level elevator landings and stairwell doors.' },
        ],
      },
      { type: 'h2', text: 'Winter in the GTA' },
      {
        type: 'p',
        text: 'From November to March, salt and slush come in on every pair of boots. Lobby floors and P-level landings need more attention than the rest of the year, and salt left on hard floors dulls the finish. Plan extra entrance mopping during storms, keep mats in rotation, and book a strip and wax in the spring once the salt season ends.',
      },
      { type: 'h2', text: 'Porters or scheduled cleaning?' },
      {
        type: 'p',
        text: 'Scheduled cleaning covers the list above at set times. A day or night porter stays on site and handles what happens in between: a spill in the elevator, an overflowing chute room, a lobby full of move-in boxes. Larger buildings and buildings with heavy resident traffic usually need both. Smaller buildings can often run on scheduled cleaning alone, with a porter added for move-in weekends or the winter months.',
      },
      { type: 'h2', text: 'Unit turnovers' },
      {
        type: 'p',
        text: 'Rental buildings also need units cleaned between tenants. Keep turnovers on the same vendor agreement as the common areas, with a set scope for a standard turnover and a separate one for units that need a heavy clean-out. That way the price is agreed before the unit is empty, and nobody waits on a quote.',
      },
      { type: 'h2', text: 'What to ask a cleaning vendor' },
      {
        type: 'ol',
        items: [
          { label: 'Is the scope written per building?', text: 'Each building should have its own list of areas, tasks and frequencies, attached to the agreement.' },
          { label: 'Who checks the work?', text: 'Ask whether there are scheduled inspections and unannounced spot checks, and who does them.' },
          { label: 'What happens when a cleaner is out?', text: 'You want to know who covers the shift, and whether you are billed for a visit that does not happen.' },
          { label: 'Will you provide a certificate of insurance for each building?', text: 'It should name the property manager or the owner as required, and come with WSIB clearance.' },
          { label: 'Can you take over from our current vendor?', text: 'A good vendor walks the building first, matches or improves the current scope, and sets a clear start date.' },
        ],
      },
      { type: 'h2', text: 'How we handle common area cleaning' },
      {
        type: 'p',
        text: 'Sea of Blue is based in Milton and looks after condo, rental and commercial buildings across the GTA, including three buildings on George Street in downtown Toronto. We do common area cleaning, day and night porters, superintendent services, unit turnovers, heavy clean-outs, post-renovation cleans and floor care.',
      },
      {
        type: 'p',
        text: 'We start by walking the building with you to confirm the scope, schedule and access. Each building then gets its own written scope and price, with a certificate of insurance naming you or the owner as required. Every recurring account gets scheduled inspections and unannounced spot checks.',
      },
      {
        type: 'p',
        text: "If a cleaner is out, a trained replacement covers the visit. If we can't cover it, we tell you and reschedule, and you aren't billed for the missed visit. We carry $5M liability coverage and are WSIB registered.",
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
