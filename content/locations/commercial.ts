import type { CityServiceContent } from './types';

/** Commercial and office cleaning city pages: /commercial/[city]. */
export const commercialCities: Record<string, CityServiceContent> = {
  toronto: {
    intro:
      'We clean offices, stores, clinics and gyms across Toronto, from the Financial District and King West to Liberty Village and Yonge and Eglinton. Every account gets a written scope, per-visit pricing and scheduled inspections.',
    localHeading: 'Commercial cleaning in Toronto',
    local: [
      {
        label: 'Offices in shared buildings:',
        text: 'Downtown offices usually sit in managed towers with security sign-in, freight elevator rules and set cleaning windows. We plan the schedule around those rules at the walkthrough so there are no surprises on the first night.',
      },
      {
        label: 'Street-front retail:',
        text: 'Stores on Queen West, King Street and the Danforth get heavy foot traffic and salt in winter. Floors and entrances get the most attention in the scope, with strip and wax or scrubbing booked as needed.',
      },
      {
        label: 'Clinics and studios:',
        text: 'Clinics, dental offices and fitness studios need exam rooms, change rooms and washrooms cleaned the same way every visit. We write those areas into the scope room by room.',
      },
    ],
    faq: [
      {
        q: 'Can you clean our Toronto office after hours?',
        a: 'Yes. Most downtown offices are cleaned after hours. We confirm building access, security sign-in and any freight elevator rules at the walkthrough.',
      },
      {
        q: 'Do you provide a certificate of insurance for Toronto buildings?',
        a: 'Yes. We carry $5M commercial general liability and can name your company or your property manager as additional insured. We are WSIB registered.',
      },
    ],
  },

  mississauga: {
    intro:
      'We clean offices, stores, clinics and warehouses across Mississauga, from City Centre and Heartland to the Airport Corporate Centre and Meadowvale. Every account gets a written scope with per-visit pricing.',
    localHeading: 'Commercial cleaning in Mississauga',
    local: [
      {
        label: 'Office parks:',
        text: 'Mississauga has large office parks near the airport, in Meadowvale and along Highway 401. These offices usually need nightly or several-times-a-week cleaning with supply restocking.',
      },
      {
        label: 'Retail plazas:',
        text: 'Plazas around Heartland, Square One and Erin Mills Town Centre have stores that need floors, washrooms and back rooms cleaned outside opening hours.',
      },
      {
        label: 'Showrooms and light industrial:',
        text: 'Many businesses here run a showroom or office in front of a warehouse. We scope the office and washroom areas separately from the floor so each gets the right schedule.',
      },
    ],
    faq: [
      {
        q: 'Do you clean offices near Pearson airport?',
        a: 'Yes. We clean offices in the Airport Corporate Centre, Meadowvale, City Centre and other parts of Mississauga.',
      },
      {
        q: 'How often should a Mississauga office be cleaned?',
        a: 'It depends on headcount and how the space is used. Offices with full staff every day usually need nightly cleaning, smaller offices often do well with two or three visits a week. We recommend a schedule at the walkthrough.',
      },
    ],
  },

  brampton: {
    intro:
      'We already clean automotive retail and service locations in Brampton every week. We also clean offices, clinics, gyms and stores across the city, each with a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Brampton',
    local: [
      {
        label: 'Automotive and service counters:',
        text: 'Parts counters, service bays and customer waiting areas collect grease, tire dust and salt. We clean the customer-facing areas and washrooms on a set schedule and add floor care where the traffic needs it.',
      },
      {
        label: 'Plazas and retail:',
        text: 'Stores along Queen Street, Bovaird and around Bramalea City Centre need cleaning before opening or after closing. We set the schedule around your hours.',
      },
      {
        label: 'Industrial offices:',
        text: 'Brampton has a lot of warehouses and distribution sites along Highway 410 and Steeles Avenue. We clean the offices, lunchrooms and washrooms inside them.',
      },
    ],
    faq: [
      {
        q: 'Do you clean automotive businesses in Brampton?',
        a: 'Yes. We clean automotive retail and service locations in Brampton on a weekly schedule, including customer areas, washrooms and floor care.',
      },
      {
        q: 'Can you clean before our store opens?',
        a: 'Yes. We schedule around your opening hours and confirm access at the walkthrough.',
      },
    ],
  },

  vaughan: {
    intro:
      'We clean offices, showrooms, clinics and gyms across Vaughan, from the Vaughan Metropolitan Centre and Concord to Woodbridge and Maple. Every account gets a written scope, per-visit pricing and scheduled inspections.',
    localHeading: 'Commercial cleaning in Vaughan',
    local: [
      {
        label: 'Offices in the VMC:',
        text: 'New office towers around the Vaughan Metropolitan Centre have modern finishes, glass and shared amenity areas. We scope glass, kitchens and washrooms in detail so they stay sharp.',
      },
      {
        label: 'Showrooms and trade counters:',
        text: 'Concord and the Highway 7 corridor have a lot of showrooms and trade counters in front of warehouses. We clean the customer-facing side to a retail standard.',
      },
      {
        label: 'Clinics and medical offices:',
        text: 'Clinics in Woodbridge and Maple need exam rooms, waiting areas and washrooms cleaned to the same written scope every visit.',
      },
    ],
    faq: [
      {
        q: 'Do you clean offices in the Vaughan Metropolitan Centre?',
        a: 'Yes. We clean offices in the VMC, Concord, Woodbridge, Maple and the rest of Vaughan.',
      },
      {
        q: 'Do you clean showrooms?',
        a: 'Yes. Showroom floors, glass and displays are written into the scope, with floor care like strip and wax or scrubbing booked as part of the program or as a one-time job.',
      },
    ],
  },

  markham: {
    intro:
      'We clean offices, clinics, stores and gyms across Markham, from the Highway 404 and Highway 7 business area to Downtown Markham, Unionville and Markham Village. Every account gets a written scope with per-visit pricing.',
    localHeading: 'Commercial cleaning in Markham',
    local: [
      {
        label: 'Tech and corporate offices:',
        text: 'Markham has a large number of tech and corporate offices along Highway 7, Woodbine Avenue and Allstate Parkway. These usually need nightly cleaning, kitchen restocking and meeting rooms reset for the next day.',
      },
      {
        label: 'Clinics and professional offices:',
        text: 'Medical, dental and professional offices in Unionville and Markham Village need consistent, room-by-room cleaning. We write each room type into the scope.',
      },
      {
        label: 'Retail and restaurants:',
        text: 'Plazas around Markville and Pacific Mall have heavy weekend traffic. We schedule floors and washrooms around your busiest days.',
      },
    ],
    faq: [
      {
        q: 'Do you clean offices in Markham overnight?',
        a: 'Yes. We clean offices after hours, nightly or several times a week, and confirm security and alarm procedures at the walkthrough.',
      },
      {
        q: 'Can you take over from our current cleaner in Markham?',
        a: 'Yes. We walk the space, match or improve the current scope, and give you a written proposal with a start date.',
      },
    ],
  },

  'richmond-hill': {
    intro:
      'We clean offices, clinics, stores and gyms across Richmond Hill, from Richmond Hill Centre and the Beaver Creek business area to the Yonge Street corridor and Oak Ridges. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Richmond Hill',
    local: [
      {
        label: 'Business parks:',
        text: 'Offices in the Beaver Creek business area and along Highway 7 East are often a mix of office space and light industrial. We scope the office, washrooms and lunchrooms on their own schedule.',
      },
      {
        label: 'Yonge Street storefronts:',
        text: 'Clinics, salons and stores along Yonge Street get steady foot traffic. Entrances and floors are written into the scope, with salt removal in winter.',
      },
      {
        label: 'Medical and dental:',
        text: 'Richmond Hill has a lot of medical and dental offices. Exam rooms, waiting areas and washrooms are cleaned to the same written list every visit.',
      },
    ],
    faq: [
      {
        q: 'Do you clean medical offices in Richmond Hill?',
        a: 'Yes. We clean clinics and dental offices to a written, room-by-room scope with scheduled inspections.',
      },
      {
        q: 'What happens if something is missed?',
        a: 'Report any in-scope deficiency in writing with photos within 24 hours. We verify it and correct it.',
      },
    ],
  },

  etobicoke: {
    intro:
      'We clean offices, stores, clinics and gyms across Etobicoke, from Etobicoke City Centre and the Queensway to Humber Bay Shores and the business parks near the airport. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Etobicoke',
    local: [
      {
        label: 'Offices near Kipling and Islington:',
        text: 'Offices around Etobicoke City Centre and the Bloor and Kipling area usually need nightly or several-times-a-week cleaning with supply restocking.',
      },
      {
        label: 'The Queensway and Sherway retail:',
        text: 'Big-box stores and plazas along the Queensway and near Sherway Gardens need floors and washrooms cleaned around long opening hours.',
      },
      {
        label: 'Industrial sites in the north end:',
        text: 'Warehouses and plants around Dixon Road and Rexdale have offices, lunchrooms and washrooms that need their own cleaning schedule.',
      },
    ],
    faq: [
      {
        q: 'Do you clean commercial spaces in south Etobicoke?',
        a: 'Yes. We clean in Mimico, New Toronto, Long Branch and Humber Bay Shores, as well as central and north Etobicoke.',
      },
      {
        q: 'Do you offer floor care in Etobicoke?',
        a: 'Yes. Strip and wax, carpet cleaning and window cleaning, as part of your program or as a one-time job.',
      },
    ],
  },

  'north-york': {
    intro:
      'We clean offices, clinics, stores and gyms across North York, from the office towers at North York Centre to Don Mills, Consumers Road and Downsview. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in North York',
    local: [
      {
        label: 'Towers along Yonge Street:',
        text: 'Offices at North York Centre and along Yonge Street sit in managed buildings with security and set cleaning windows. We plan around those rules at the walkthrough.',
      },
      {
        label: 'Consumers Road and Don Mills:',
        text: 'Low-rise office parks at Consumers Road and in Don Mills often have kitchens, boardrooms and several washrooms per floor. We write each into the scope with its own frequency.',
      },
      {
        label: 'Medical and professional offices:',
        text: 'North York has many medical buildings and professional offices. Exam rooms and waiting areas are cleaned to the same written list every visit.',
      },
    ],
    faq: [
      {
        q: 'Do you clean offices at Consumers Road?',
        a: 'Yes. We clean offices at Consumers Road, North York Centre, Don Mills, Downsview and the rest of North York.',
      },
      {
        q: 'Do you restock supplies?',
        a: 'Yes. Supply restocking for washrooms and kitchens can be included in your office cleaning scope.',
      },
    ],
  },

  scarborough: {
    intro:
      'We clean offices, stores, clinics and gyms across Scarborough, from Scarborough City Centre and the Progress Avenue business area to Agincourt and the Golden Mile. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Scarborough',
    local: [
      {
        label: 'Business parks:',
        text: 'Offices and light industrial units along Progress Avenue, Milner and McNicoll need offices, lunchrooms and washrooms cleaned on a set schedule.',
      },
      {
        label: 'Plazas and restaurants:',
        text: 'Scarborough has a lot of busy plazas in Agincourt and along Sheppard and Kennedy. We clean floors, washrooms and back of house before opening or after close.',
      },
      {
        label: 'Clinics:',
        text: 'Medical and dental clinics get a room-by-room written scope, with waiting areas and washrooms cleaned the same way each visit.',
      },
    ],
    faq: [
      {
        q: 'Do you clean restaurants and plazas in Scarborough?',
        a: 'Yes. We clean front of house, washrooms and floors on a schedule that fits your hours, and confirm any back-of-house work at the walkthrough.',
      },
      {
        q: 'Do you cover all of Scarborough?',
        a: 'Yes. We clean commercial spaces in Agincourt, Malvern, Wexford, Scarborough City Centre, Guildwood, Birch Cliff and the rest of Scarborough.',
      },
    ],
  },

  oakville: {
    intro:
      'We clean offices, clinics, stores and gyms across Oakville, from the Uptown Core and Midtown to downtown Lakeshore Road and the business areas along the QEW. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Oakville',
    local: [
      {
        label: 'Corporate offices:',
        text: 'Oakville has many head offices and professional firms along the QEW and in the Uptown Core. These usually need nightly cleaning with kitchen and boardroom resets.',
      },
      {
        label: 'Downtown boutiques:',
        text: 'Shops and restaurants on Lakeshore Road and in Kerr Village are small but high-touch. Glass, entrances and washrooms get the most attention.',
      },
      {
        label: 'Clinics and wellness studios:',
        text: 'Medical, dental and wellness clinics get a written scope by room so each visit is cleaned the same way.',
      },
    ],
    faq: [
      {
        q: 'Do you clean offices in the Oakville Uptown Core?',
        a: 'Yes. We clean offices in the Uptown Core, Midtown, downtown Oakville, Bronte and along the QEW.',
      },
      {
        q: 'How long does the walkthrough take?',
        a: 'About 30 minutes on site. We measure, note fixtures and finishes, and confirm your priorities and schedule windows, then send a written proposal.',
      },
    ],
  },

  burlington: {
    intro:
      'We clean offices, clinics, stores and gyms across Burlington, from downtown Brant Street to the business areas along Harvester Road, Fairview Street and the North Service Road. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Burlington',
    local: [
      {
        label: 'Office corridors:',
        text: 'Offices along Harvester Road, the North Service Road and near the 407 are often single-tenant buildings. We scope each floor with its own kitchen, washroom and meeting room needs.',
      },
      {
        label: 'Downtown shops and restaurants:',
        text: 'Brant Street storefronts and restaurants need floors, glass and washrooms cleaned around opening hours, with extra attention in winter.',
      },
      {
        label: 'Gyms and studios:',
        text: 'Fitness studios get floors, equipment areas, change rooms and washrooms cleaned on a schedule built around class times.',
      },
    ],
    faq: [
      {
        q: 'Do you clean gyms in Burlington?',
        a: 'Yes. We clean floors, equipment areas, change rooms and washrooms, scheduled around your class times.',
      },
      {
        q: 'Do you need a contract for commercial cleaning?',
        a: 'Every account gets a written proposal with scope and per-visit pricing. We go over terms with you before anything starts.',
      },
    ],
  },

  milton: {
    intro:
      'Sea of Blue is based in Milton, and we already clean a newly built clinic here every week. We clean offices, stores, clinics and gyms across Milton, each with a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Milton',
    local: [
      {
        label: 'New buildings:',
        text: 'Milton has a lot of newly built plazas and offices. New finishes need the right products from day one, so we note floors, counters and fixtures at the walkthrough.',
      },
      {
        label: 'Business parks:',
        text: 'Offices and light industrial units along Steeles Avenue, Derry Road and James Snow Parkway need offices, lunchrooms and washrooms cleaned on a set schedule.',
      },
      {
        label: 'Downtown Main Street:',
        text: 'Shops, clinics and offices along Main Street get steady foot traffic. Entrances and floors get extra attention in the winter months.',
      },
    ],
    faq: [
      {
        q: 'Are you a local Milton cleaning company?',
        a: 'Yes. Sea of Blue is based in Milton, so local accounts are the shortest drive for our crews.',
      },
      {
        q: 'Do you clean clinics in Milton?',
        a: 'Yes. We clean a newly built clinic in Milton every week, and we clean medical, dental and professional offices to a written, room-by-room scope.',
      },
    ],
  },

  pickering: {
    intro:
      'We clean offices, stores, clinics and gyms across Pickering, from Pickering City Centre to the business areas along Brock Road and Highway 401. Every account gets a written scope and per-visit pricing.',
    localHeading: 'Commercial cleaning in Pickering',
    local: [
      {
        label: 'City Centre retail:',
        text: 'Stores and restaurants around Pickering City Centre see heavy weekend traffic. Floors, washrooms and entrances are scheduled around your busiest days.',
      },
      {
        label: 'Brock Road and the 401:',
        text: 'Offices and light industrial units along Brock Road need offices, lunchrooms and washrooms cleaned on their own schedule.',
      },
      {
        label: 'Clinics and studios:',
        text: 'Clinics and fitness studios in Pickering get a room-by-room written scope so each visit is cleaned the same way.',
      },
    ],
    faq: [
      {
        q: 'Do you clean businesses in Pickering?',
        a: 'Yes. Pickering is in our commercial service area, and we have completed fit-out cleaning at Pickering City Centre.',
      },
      {
        q: 'Can you do a one-time deep clean?',
        a: 'Yes. We do one-time deep cleans and floor care as well as recurring cleaning.',
      },
    ],
  },
};
