import type { CityServiceContent } from './types';

/** House cleaning city pages: /residential/[city]. */
export const residentialCities: Record<string, CityServiceContent> = {
  milton: {
    intro:
      'Sea of Blue is based in Milton, so homes here are the shortest drive for our crews. Pick one of five packages, see every task listed, and get your price online in about a minute.',
    localHeading: 'What Milton homes usually need',
    local: [
      {
        label: 'Newer builds:',
        text: 'Most of Milton went up in the last twenty years, from Hawthorne Village and Dempsey to Ford and Cobban. These homes mostly need steady upkeep of floors, kitchens and two or three bathrooms, which is exactly what Standard and Standard Plus cover.',
      },
      {
        label: 'Move-ins on new phases:',
        text: 'New phases keep closing south of Louis St. Laurent. If you are getting the keys to a new or resale home, the Move-In / Move-Out package cleans inside every cabinet, closet and appliance while the house is still empty.',
      },
      {
        label: 'Older homes in Old Milton:',
        text: 'Houses near Main Street and in Timberlea are older, with more trim, older floors and more detail to clean. Book a Deep Clean first, then regular Standard visits keep them at that level.',
      },
    ],
    faq: [
      {
        q: 'Do you clean homes in every part of Milton?',
        a: 'Yes. We clean homes across Milton, from Old Milton and Timberlea to Hawthorne Village, Beaty, Willmott, Ford and the newer areas south of Louis St. Laurent.',
      },
      {
        q: 'Can I set up recurring house cleaning in Milton?',
        a: 'Yes. Standard and Standard Plus can run weekly, bi-weekly or monthly, and recurring plans are priced lower per visit than a one-time clean. Most clients start with a Deep Clean so the regular visits keep the home at that level.',
      },
    ],
  },

  mississauga: {
    intro:
      'From condos at City Centre and Port Credit to detached homes in Churchill Meadows and Erin Mills, we clean every kind of home in Mississauga. Five packages, every task listed, and an online price in about a minute.',
    localHeading: 'What Mississauga homes usually need',
    local: [
      {
        label: 'Condos near Square One and Port Credit:',
        text: 'Condo units are smaller but get heavy kitchen and bathroom use. Standard visits cover them well, and we work with concierge key drop-offs so you do not need to be home.',
      },
      {
        label: 'Family homes in the west end:',
        text: 'Larger homes in Churchill Meadows, Lisgar and Meadowvale often have three or more bathrooms and busy kitchens. Standard Plus adds baseboards, cabinet fronts and light fixtures so they do not build up between visits.',
      },
      {
        label: 'Older homes in Mineola and Clarkson:',
        text: 'Older houses on bigger lots in Mineola, Clarkson and Streetsville have more trim and more detail. A Deep Clean or Full Reset is the right first visit there.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condos in Mississauga?',
        a: 'Yes. We clean condo units across Mississauga, including City Centre and Port Credit. Leave a key with concierge or use a lockbox, and we text you when your cleaner is on the way and when the job is done.',
      },
      {
        q: 'Do you do move-out cleaning in Mississauga?',
        a: 'Yes. The Move-In / Move-Out package is built for vacant units and homes, with every cabinet, closet and included appliance cleaned to a landlord and realtor grade finish.',
      },
    ],
  },

  oakville: {
    intro:
      'We clean homes across Oakville, from Old Oakville and Bronte to Glen Abbey, Joshua Creek and the new subdivisions north of Dundas. Choose from five packages with every task listed and get your price online.',
    localHeading: 'What Oakville homes usually need',
    local: [
      {
        label: 'Larger homes:',
        text: 'Many Oakville homes have four or more bathrooms and a lot of finished space. Detail packages on larger homes are billed hourly and quoted as a range, then confirmed once your cleaner sees the home, so you never pay for a guess.',
      },
      {
        label: 'Finishes that need care:',
        text: 'Stone counters, glass showers and hardwood are common here. Standard Plus adds cabinet fronts, full backsplash and light fixtures, which is where finer finishes show dust first.',
      },
      {
        label: 'New homes north of Dundas:',
        text: 'The newer subdivisions north of Dundas Street often need a move-in clean before furniture arrives. The Move-In / Move-Out package covers inside every cabinet, closet and appliance.',
      },
    ],
    faq: [
      {
        q: 'How is house cleaning priced for larger Oakville homes?',
        a: 'Standard and Standard Plus are priced by size and bathrooms and the online price is firm once we confirm your details. Deep Clean, Full Reset and Move-In / Move-Out on larger homes are quoted as a range and confirmed before any work starts.',
      },
      {
        q: 'Do you clean homes in Bronte and Old Oakville?',
        a: 'Yes. We clean homes in Bronte, Old Oakville, Kerr Village, Glen Abbey, River Oaks, Joshua Creek, Iroquois Ridge and the rest of Oakville.',
      },
    ],
  },

  burlington: {
    intro:
      'We clean homes in every part of Burlington, from downtown condos near Brant Street to Alton Village, Millcroft and Aldershot. Five packages, every task listed, and a price online in about a minute.',
    localHeading: 'What Burlington homes usually need',
    local: [
      {
        label: 'Downtown condos and townhomes:',
        text: 'Units near the lake and Brant Street are compact and easy to keep up with a bi-weekly Standard clean. We can work from a concierge key or lockbox.',
      },
      {
        label: 'Family homes in Alton and Millcroft:',
        text: 'Alton Village, Millcroft and Headon Forest have a lot of family homes with busy kitchens and several bathrooms. Standard Plus covers baseboards, inside the microwave and shower grout spot-scrubs on every visit.',
      },
      {
        label: 'Older homes in Aldershot and Roseland:',
        text: 'Older homes south of the QEW and in Aldershot have more detail and older floors. Start with a Deep Clean, then keep it there with regular visits.',
      },
    ],
    faq: [
      {
        q: 'Do you clean homes in north Burlington?',
        a: 'Yes. We clean in Alton Village, Millcroft, Headon Forest, Brant Hills, Tyandaga and Orchard, as well as downtown, Roseland and Aldershot.',
      },
      {
        q: 'Do I need to be home for my Burlington clean?',
        a: 'No. Most recurring clients leave a key, a lockbox code or a concierge instruction. You get a text when your cleaner is on the way and another when the job is complete.',
      },
    ],
  },

  brampton: {
    intro:
      'We clean homes across Brampton, from Springdale and Castlemore to Mount Pleasant, Credit Valley and Bramalea. Pick a package, see every task listed, and get your price online in about a minute.',
    localHeading: 'What Brampton homes usually need',
    local: [
      {
        label: 'Big households, busy kitchens:',
        text: 'Many Brampton homes are full family houses with heavy daily kitchen use. Deep Clean includes degreasing the range hood and cleaning inside the oven and fridge, and Standard Plus keeps cabinet fronts and backsplash clean between visits.',
      },
      {
        label: 'Basement suites and rentals:',
        text: 'If you rent out a basement or a whole unit, the Move-In / Move-Out package gets a vacant unit ready for the next tenant, with every cabinet, closet and included appliance cleaned.',
      },
      {
        label: 'Newer homes in the north and west:',
        text: 'Newer subdivisions in Mount Pleasant, Fletcher\'s Meadow and Castlemore usually need steady upkeep rather than a full reset. A bi-weekly or weekly Standard plan works well there.',
      },
    ],
    faq: [
      {
        q: 'Do you clean basement apartments in Brampton?',
        a: 'Yes. We clean basement suites and rental units, occupied or vacant. For a vacant unit between tenants, book Move-In / Move-Out.',
      },
      {
        q: 'Is the online price the final price in Brampton?',
        a: 'For Standard and Standard Plus, yes, once we confirm your details. Deep Clean, Full Reset and Move-In / Move-Out are quoted as a range and confirmed on arrival, and you approve the number before work starts.',
      },
    ],
  },

  toronto: {
    intro:
      'We clean condos, townhomes and houses across Toronto, from King West and Liberty Village to the Annex, Leslieville and Yonge and Eglinton. Five packages, every task listed, and a price online in about a minute.',
    localHeading: 'What Toronto homes usually need',
    local: [
      {
        label: 'Condos:',
        text: 'A lot of downtown homes are condo units. Tell us about concierge sign-in, parking or elevator booking when you book, and we text you when your cleaner arrives and leaves.',
      },
      {
        label: 'Older houses:',
        text: 'Semis and detached homes in Riverdale, the Annex and High Park are often a hundred years old, with original trim, radiators and narrow stairs. A Deep Clean or Full Reset is the right first visit.',
      },
      {
        label: 'Move-outs at lease end:',
        text: 'Leases end all through the year in Toronto. The Move-In / Move-Out package gets a vacant unit back to a landlord grade finish so you can hand over the keys.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condos in downtown Toronto?',
        a: 'Yes. We clean condo units across downtown and midtown Toronto. Tell us about any building rules, like parking, elevator booking or concierge sign-in, when you book.',
      },
      {
        q: 'Do you do end-of-lease cleaning in Toronto?',
        a: 'Yes. Book Move-In / Move-Out for a vacant unit. It covers every cabinet, drawer and closet, all baseboards and fixtures, window tracks and the inside of all included appliances.',
      },
    ],
  },

  caledon: {
    intro:
      'We clean homes across Caledon, from Bolton and Mayfield West to Caledon East, Inglewood and the rural properties in between. Five packages, every task listed, and an online price in about a minute.',
    localHeading: 'What Caledon homes usually need',
    local: [
      {
        label: 'Larger rural properties:',
        text: 'Estate homes and country properties around Caledon East, Palgrave and Belfountain are often large, with mudrooms and more floor to cover. Larger homes on detail packages are quoted as a range and confirmed on arrival.',
      },
      {
        label: 'Newer subdivisions:',
        text: 'Bolton, Valleywood and Mayfield West have newer family homes that suit a recurring Standard or Standard Plus plan.',
      },
      {
        label: 'Mud, dust and pets:',
        text: 'Country roads and yards bring in more dirt. Standard Plus adds baseboards and vacuuming under reachable furniture edges, which is where that builds up.',
      },
    ],
    faq: [
      {
        q: 'Do you travel to rural Caledon?',
        a: 'Yes. We clean in Bolton, Caledon East, Caledon Village, Mayfield West, Inglewood, Palgrave, Alton and Belfountain. Tell us about long driveways or gate codes when you book.',
      },
      {
        q: 'Can you clean a large country home in one visit?',
        a: 'Yes. For larger homes on Deep Clean, Full Reset or Move-In / Move-Out we quote a range and confirm the price once your cleaner sees the home, and you approve it before work starts.',
      },
    ],
  },

  orangeville: {
    intro:
      'We clean homes in Orangeville, from the older streets around downtown Broadway to the newer subdivisions on the edges of town. Choose from five packages with every task listed and get your price online.',
    localHeading: 'What Orangeville homes usually need',
    local: [
      {
        label: 'Older homes near Broadway:',
        text: 'Houses close to downtown are older, with more trim, older floors and more detail. A Deep Clean first, then regular visits, is the easiest way to keep them up.',
      },
      {
        label: 'Newer family homes:',
        text: 'Newer subdivisions in town suit a recurring Standard or Standard Plus plan, weekly, bi-weekly or monthly.',
      },
      {
        label: 'Winter salt and slush:',
        text: 'Orangeville winters are long and snowy, so entrances and floors take the most wear. Every package includes vacuuming and mopping all floors, and Standard Plus adds baseboards.',
      },
    ],
    faq: [
      {
        q: 'Do you clean homes in Orangeville regularly?',
        a: 'Yes. Orangeville is in our residential service area. Recurring Standard and Standard Plus plans can run weekly, bi-weekly or monthly.',
      },
      {
        q: 'Do I need an in-home estimate in Orangeville?',
        a: 'No. You get a written price online in about a minute. Detail packages on larger homes are quoted as a range and confirmed on arrival.',
      },
    ],
  },

  guelph: {
    intro:
      'We clean homes and rentals across Guelph, from Old University and Exhibition Park to Kortright Hills and Westminster Woods. Five packages, every task listed, and a price online in about a minute.',
    localHeading: 'What Guelph homes usually need',
    local: [
      {
        label: 'Student rentals:',
        text: 'Many homes near the University of Guelph are rented to students, and a lot of leases turn over in the spring. Move-In / Move-Out gets a vacant unit ready for the next tenant in one visit.',
      },
      {
        label: 'Older homes downtown:',
        text: 'Houses in the Ward, Exhibition Park and around downtown are older stone and brick homes with more detail. Start with a Deep Clean.',
      },
      {
        label: 'Family homes in the south end:',
        text: 'Westminster Woods, Hanlon Creek and Kortright Hills have newer family homes that suit a bi-weekly or monthly Standard Plus plan.',
      },
    ],
    faq: [
      {
        q: 'Do you clean student rentals in Guelph?',
        a: 'Yes. Landlords book Move-In / Move-Out between tenants. It covers every cabinet, closet and included appliance, plus walls spot-washed where reachable.',
      },
      {
        q: 'Which parts of Guelph do you cover?',
        a: 'All of Guelph, including downtown, Old University, the Ward, Exhibition Park, Two Rivers, Grange Hill East, Kortright Hills, Hanlon Creek and Westminster Woods.',
      },
    ],
  },
};
