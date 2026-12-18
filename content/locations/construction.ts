import type { CityServiceContent } from './types';

/** Post-construction cleaning city pages: /construction/[city]. */
export const constructionCities: Record<string, CityServiceContent> = {
  toronto: {
    intro:
      'We clean job sites for general contractors across Toronto, including restaurant and gym fit-outs downtown and condo work on George Street. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Toronto',
    local: [
      {
        label: 'Tight downtown sites:',
        text: 'Downtown fit-outs come with loading dock bookings, freight elevator windows and landlord rules. Our field supervisor plans the crew around those at the start, so cleaning does not hold up the trades.',
      },
      {
        label: 'Retail and restaurant fit-outs:',
        text: 'Quick-service restaurants and street-front stores need a fast final clean before inspection and opening day. We book it to your turnover date and photograph every phase.',
      },
      {
        label: 'Condo and mid-rise work:',
        text: 'For residential buildings we clean suites, corridors and amenity spaces phase by phase, then hand over to ongoing janitorial if the owner wants one vendor.',
      },
    ],
    faq: [
      {
        q: 'Have you done construction cleaning in downtown Toronto?',
        a: 'Yes. Our Toronto work includes a quick-service restaurant on Richmond Street, a gym fit-out on Gerrard Street, and condo and office work on George Street.',
      },
      {
        q: 'Can you work around building and loading dock rules?',
        a: 'Yes. Tell us the dock, elevator and noise rules when you send the scope, and the field supervisor schedules the crew around them.',
      },
    ],
  },

  mississauga: {
    intro:
      'We clean job sites for general contractors across Mississauga, from City Centre towers to fit-outs in the Heartland and airport areas. Book any single phase, from the daily site clean to the final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Mississauga',
    local: [
      {
        label: 'Tower and mid-rise projects:',
        text: 'City Centre, Port Credit and the Lakeview waterfront have major residential construction. We clean suites and common areas floor by floor as each phase is ready.',
      },
      {
        label: 'Commercial fit-outs:',
        text: 'Retail, office and restaurant fit-outs around Heartland, Square One and the airport often run on tight turnover dates. We book the final clean to your handover date.',
      },
      {
        label: 'Industrial and warehouse:',
        text: 'For new warehouse and industrial units, we clean the office and washroom areas to an occupancy standard and handle dust removal on the floor before handover.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo projects in Mississauga?',
        a: 'Yes. We clean suites, corridors and amenity areas phase by phase, with a field supervisor on site and every phase photographed.',
      },
      {
        q: 'How do you price a Mississauga project?',
        a: 'By phase and square foot, with exclusions stated up front. Send drawings, square footage and the schedule, and we send a priced proposal.',
      },
    ],
  },

  brampton: {
    intro:
      'We clean job sites for general contractors and builders across Brampton, from new subdivisions to plaza fit-outs and industrial units. Book the rough, pre-final, final or daily site clean, or all four.',
    localHeading: 'Construction cleaning in Brampton',
    local: [
      {
        label: 'New homes and townhomes:',
        text: 'Builders in Mount Pleasant, Credit Valley and north Brampton need homes cleaned before the pre-delivery inspection. We clean to a closing standard and fix anything flagged in writing within 24 hours.',
      },
      {
        label: 'Plaza and retail fit-outs:',
        text: 'New plazas along Bovaird, Mayfield and Queen Street need final cleans timed to tenant handover.',
      },
      {
        label: 'Industrial buildings:',
        text: 'New warehouses near Highway 410 and Steeles need office areas, washrooms and lunchrooms cleaned to occupancy standard before handover.',
      },
    ],
    faq: [
      {
        q: 'Do you clean new homes before PDI in Brampton?',
        a: 'Yes. We clean new homes and townhomes to a closing standard before the pre-delivery inspection, and correct anything reported in writing with photos within 24 hours.',
      },
      {
        q: 'Can you supply a COI naming our company?',
        a: 'Yes. We send a certificate of insurance for each project naming you as additional insured, plus our WSIB clearance certificate.',
      },
    ],
  },

  vaughan: {
    intro:
      'We clean job sites for general contractors across Vaughan, from towers in the Vaughan Metropolitan Centre to fit-outs in Concord and Woodbridge. Book any phase, or all four from daily site cleans to final turnover.',
    localHeading: 'Construction cleaning in Vaughan',
    local: [
      {
        label: 'VMC towers:',
        text: 'The Vaughan Metropolitan Centre has some of the largest residential and office construction north of Toronto. We clean floor by floor as each phase is ready for the next trade.',
      },
      {
        label: 'Commercial and showroom fit-outs:',
        text: 'Showrooms and offices along Highway 7 and in Concord have large glass areas and polished floors that need careful dust and adhesive removal in the pre-final clean.',
      },
      {
        label: 'Custom homes in Kleinburg:',
        text: 'Custom builds and major renovations in Kleinburg and Woodbridge need a detailed final clean before the owner moves in.',
      },
    ],
    faq: [
      {
        q: 'Do you clean high-rise projects in Vaughan?',
        a: 'Yes. We clean suites, corridors and amenity spaces phase by phase with a field supervisor as your single point of contact.',
      },
      {
        q: 'Do you clean custom homes after construction?',
        a: 'Yes. We do rough, pre-final and final cleans on custom homes and major renovations.',
      },
    ],
  },

  markham: {
    intro:
      'We clean job sites for general contractors across Markham, from Downtown Markham and Cornell to office and clinic fit-outs along Highway 7. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Markham',
    local: [
      {
        label: 'Downtown Markham:',
        text: 'Downtown Markham has steady mid-rise and tower construction. We clean suites and common areas phase by phase and hand over to ongoing cleaning if the owner wants one vendor.',
      },
      {
        label: 'Office and clinic fit-outs:',
        text: 'Tech offices, clinics and dental offices along Highway 7 and Woodbine need a final clean to occupancy standard, with fixtures and vents cleaned of construction dust.',
      },
      {
        label: 'New homes:',
        text: 'Builders in Cornell, Berczy Village and the newer areas of north Markham need homes cleaned before the pre-delivery inspection.',
      },
    ],
    faq: [
      {
        q: 'Do you clean medical fit-outs in Markham?',
        a: 'Yes. We clean clinic and dental fit-outs to a final turnover standard, including vents, light fixtures and every surface in exam rooms.',
      },
      {
        q: 'Can we book just the final clean?',
        a: 'Yes. Book any single phase, or all of them.',
      },
    ],
  },

  'richmond-hill': {
    intro:
      'We clean job sites for general contractors across Richmond Hill, from towers near Yonge and Highway 7 to custom homes in Oak Ridges and Bayview Hill. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Richmond Hill',
    local: [
      {
        label: 'Yonge corridor towers:',
        text: 'Richmond Hill Centre and the Yonge Street corridor have ongoing mid-rise and tower construction. We clean floor by floor as each phase is ready.',
      },
      {
        label: 'Custom homes and renovations:',
        text: 'Large custom homes in Bayview Hill, Oak Ridges and Mill Pond need a detailed final clean, including glass, fixtures and drywall dust inside cabinets.',
      },
      {
        label: 'Commercial fit-outs:',
        text: 'Clinics, offices and stores in plazas along Yonge and Highway 7 need a final clean timed to opening.',
      },
    ],
    faq: [
      {
        q: 'Do you clean new custom homes in Richmond Hill?',
        a: 'Yes. We do rough, pre-final and final cleans on custom homes and major renovations.',
      },
      {
        q: 'Who is our contact on site?',
        a: 'A field supervisor runs every project and is your single point of contact.',
      },
    ],
  },

  etobicoke: {
    intro:
      'We clean job sites for general contractors across Etobicoke, from Humber Bay Shores condos to fit-outs on the Queensway and at Etobicoke City Centre. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Etobicoke',
    local: [
      {
        label: 'Waterfront condos:',
        text: 'Humber Bay Shores and Mimico have dense condo construction. We clean suites, corridors and amenity areas phase by phase.',
      },
      {
        label: 'The Queensway and Six Points:',
        text: 'Retail and mixed-use projects along the Queensway and around Etobicoke City Centre need final cleans timed to tenant handover.',
      },
      {
        label: 'Industrial units near the airport:',
        text: 'New and renovated industrial units in the north end need office and washroom areas cleaned to occupancy standard.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo suites after construction in Etobicoke?',
        a: 'Yes. We clean suites to a turnover standard, including inside cabinets, appliances, window tracks and fixtures.',
      },
      {
        q: 'What if something is missed at handover?',
        a: 'Send it in writing with photos within 24 hours. We verify it and fix anything in scope.',
      },
    ],
  },

  'north-york': {
    intro:
      'We clean job sites for general contractors across North York, from towers along Yonge Street to office, clinic and retail fit-outs in Don Mills and Downsview. Book any phase, or all four.',
    localHeading: 'Construction cleaning in North York',
    local: [
      {
        label: 'Towers on Yonge and Sheppard:',
        text: 'North York Centre and the Sheppard corridor have steady condo construction. We clean floor by floor as each phase is ready for the next trade.',
      },
      {
        label: 'Office renovations:',
        text: 'Office floors at North York Centre and Consumers Road are often renovated while the rest of the building stays occupied. We keep dust contained and clean around tenant hours.',
      },
      {
        label: 'Custom homes:',
        text: 'Custom homes in York Mills, Bayview Village and Willowdale need detailed final cleans before move-in.',
      },
    ],
    faq: [
      {
        q: 'Can you clean in an occupied office building?',
        a: 'Yes. We schedule around tenant hours and building rules, and keep construction dust out of occupied areas.',
      },
      {
        q: 'Do you clean new custom homes in North York?',
        a: 'Yes. We do rough, pre-final and final cleans on custom homes and major renovations.',
      },
    ],
  },

  scarborough: {
    intro:
      'We clean job sites for general contractors across Scarborough, from the Golden Mile and Scarborough City Centre to plaza and clinic fit-outs in Agincourt. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Scarborough',
    local: [
      {
        label: 'Golden Mile and City Centre:',
        text: 'Large mixed-use projects along Eglinton East and around Scarborough City Centre need cleaning at every phase, from daily site cleans to final turnover.',
      },
      {
        label: 'Plaza fit-outs:',
        text: 'Restaurants, clinics and stores in Agincourt and along Sheppard and Kennedy need final cleans timed to opening.',
      },
      {
        label: 'Renovations:',
        text: 'Home renovations and additions in Birch Cliff, Guildwood and Cliffside need dust removal from every surface before the family moves back in.',
      },
    ],
    faq: [
      {
        q: 'Do you clean restaurant fit-outs in Scarborough?',
        a: 'Yes. We clean restaurant and retail fit-outs to an opening-day standard, with every phase photographed.',
      },
      {
        q: 'Do you clean after home renovations?',
        a: 'Yes. Renovations are one of the project types we clean, from rough clean to final.',
      },
    ],
  },

  oakville: {
    intro:
      'We clean job sites for general contractors and builders across Oakville, from custom homes in south Oakville to new subdivisions north of Dundas and office fit-outs along the QEW. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Oakville',
    local: [
      {
        label: 'Custom homes:',
        text: 'South Oakville has a lot of custom builds and full renovations with stone, glass and fine millwork. The pre-final and final cleans remove adhesive, paint and fixture dust without damaging finishes.',
      },
      {
        label: 'New subdivisions:',
        text: 'Builders north of Dundas Street need homes cleaned before the pre-delivery inspection and closing.',
      },
      {
        label: 'Office and clinic fit-outs:',
        text: 'Offices and clinics along the QEW and in the Uptown Core need final cleans timed to move-in.',
      },
    ],
    faq: [
      {
        q: 'Do you clean custom homes after construction in Oakville?',
        a: 'Yes. We do rough, pre-final and final cleans on custom homes and major renovations, and window and fixture detailing is available with any phase.',
      },
      {
        q: 'Are you WSIB registered?',
        a: 'Yes. We send our WSIB clearance certificate and a certificate of insurance naming you as additional insured.',
      },
    ],
  },

  burlington: {
    intro:
      'We clean job sites for general contractors across Burlington, from downtown mid-rise projects to fit-outs along Fairview Street and new homes in the north end. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Burlington',
    local: [
      {
        label: 'Downtown mid-rise:',
        text: 'New condo and mixed-use buildings near Brant Street and the lake need suites and common areas cleaned phase by phase.',
      },
      {
        label: 'Commercial fit-outs:',
        text: 'Plaza and office fit-outs along Fairview Street, Appleby Line and the North Service Road need final cleans timed to opening.',
      },
      {
        label: 'Renovations:',
        text: 'Renovations of older homes in Roseland and Aldershot leave fine dust in every room. The rough and final cleans clear it before move-in.',
      },
    ],
    faq: [
      {
        q: 'Do you clean condo projects in Burlington?',
        a: 'Yes. We clean suites, corridors and amenity areas phase by phase, with a field supervisor on site.',
      },
      {
        q: 'Can you work around our trades?',
        a: 'Yes. We schedule around your trades and site access.',
      },
    ],
  },

  milton: {
    intro:
      'Sea of Blue is based in Milton, so local job sites are the shortest drive for our crews and field supervisor. We clean new homes, plazas and industrial units for builders and general contractors across Milton.',
    localHeading: 'Construction cleaning in Milton',
    local: [
      {
        label: 'New subdivisions:',
        text: 'Milton keeps adding new phases south of Louis St. Laurent and in Cobban and Ford. We clean new homes before the pre-delivery inspection and closing.',
      },
      {
        label: 'Plazas and clinics:',
        text: 'New plazas and clinic fit-outs across Milton need a final clean timed to opening.',
      },
      {
        label: 'Industrial along the 401:',
        text: 'New warehouses near Highway 401 and James Snow Parkway need office areas and washrooms cleaned to occupancy standard before handover.',
      },
    ],
    faq: [
      {
        q: 'Are you a local construction cleaning company in Milton?',
        a: 'Yes. Sea of Blue is based in Milton and cleans job sites across Halton and the GTA.',
      },
      {
        q: 'Do you clean new homes before closing in Milton?',
        a: 'Yes. We clean new homes to a closing standard before the pre-delivery inspection.',
      },
    ],
  },

  pickering: {
    intro:
      'We clean job sites for general contractors across Pickering, and we have completed fit-out cleaning at Pickering City Centre. Book the daily, rough, pre-final or final turnover clean, or all four.',
    localHeading: 'Construction cleaning in Pickering',
    local: [
      {
        label: 'City Centre redevelopment:',
        text: 'Pickering City Centre is changing, with new retail and residential construction. We clean fit-outs and residential phases to turnover standard.',
      },
      {
        label: 'Seaton and Duffin Heights:',
        text: 'Builders in Seaton and Duffin Heights need new homes cleaned before the pre-delivery inspection.',
      },
      {
        label: 'Entertainment and hospitality:',
        text: 'Large venues like restaurants and recreation spaces have a lot of floor, glass and fixtures to clean before opening. We bring the crew size the job needs.',
      },
    ],
    faq: [
      {
        q: 'Have you done construction cleaning in Pickering?',
        a: 'Yes. We have completed fit-out cleaning at Pickering City Centre.',
      },
      {
        q: 'How do we get on your schedule?',
        a: 'Send drawings, square footage and the schedule. We send a priced proposal by phase and square foot.',
      },
    ],
  },

  kitchener: {
    intro:
      'We take construction cleaning projects in Kitchener for general contractors, from downtown and Innovation District fit-outs to new residential buildings. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Kitchener',
    local: [
      {
        label: 'Downtown and the Innovation District:',
        text: 'Office conversions and tech fit-outs downtown need final cleans to an occupancy standard, with exposed ceilings and ductwork cleaned of dust.',
      },
      {
        label: 'New residential along the ION:',
        text: 'Mid-rise and tower projects along the ION light rail corridor need suites and common areas cleaned phase by phase.',
      },
      {
        label: 'Travel and pricing:',
        text: 'Kitchener is outside our everyday area, so we take work here by project. Travel is built into your proposal up front.',
      },
    ],
    faq: [
      {
        q: 'Do you travel to Kitchener for construction cleaning?',
        a: 'Yes. We take projects in Kitchener and the rest of Waterloo Region, priced by phase and square foot with travel included in the proposal.',
      },
      {
        q: 'Will a supervisor be on site?',
        a: 'Yes. A field supervisor runs every project, wherever it is.',
      },
    ],
  },

  waterloo: {
    intro:
      'We take construction cleaning projects in Waterloo for general contractors, from Uptown fit-outs to student residences and offices near the universities. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Waterloo',
    local: [
      {
        label: 'Student housing:',
        text: 'Purpose-built student buildings near the University of Waterloo and Wilfrid Laurier often open on a fixed September date. We schedule the final clean to that date.',
      },
      {
        label: 'Tech offices:',
        text: 'Offices in Uptown Waterloo and the research and technology park need final cleans to an occupancy standard.',
      },
      {
        label: 'Travel and pricing:',
        text: 'Waterloo is outside our everyday area, so we take work here by project, with travel built into your proposal.',
      },
    ],
    faq: [
      {
        q: 'Can you meet a September move-in date?',
        a: 'Send the schedule early. We plan the crew size and phases around your handover date and put it in writing in the proposal.',
      },
      {
        q: 'Do you clean in Waterloo regularly?',
        a: 'We take Waterloo work by project rather than on a recurring basis, priced with travel included.',
      },
    ],
  },

  cambridge: {
    intro:
      'We take construction cleaning projects in Cambridge for general contractors, from industrial buildings along Highway 401 to retail and residential work in Galt, Preston and Hespeler. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Cambridge',
    local: [
      {
        label: 'Industrial and warehouse:',
        text: 'Cambridge has a lot of new industrial construction near the 401. We clean office areas, washrooms and lunchrooms to an occupancy standard before handover.',
      },
      {
        label: 'Retail and plazas:',
        text: 'New plazas and fit-outs along Hespeler Road need final cleans timed to tenant opening.',
      },
      {
        label: 'Travel and pricing:',
        text: 'Cambridge is outside our everyday area, so we take work here by project, with travel built into your proposal.',
      },
    ],
    faq: [
      {
        q: 'Do you clean new industrial buildings in Cambridge?',
        a: 'Yes. We clean the office and amenity areas to occupancy standard and handle construction dust on the floor before handover.',
      },
      {
        q: 'How far do you travel?',
        a: 'The GTA and Golden Horseshoe regularly, and further in Ontario by project.',
      },
    ],
  },

  guelph: {
    intro:
      'We take construction cleaning projects in Guelph for general contractors, from downtown fit-outs to industrial work in the Hanlon business parks and new homes in the south end. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Guelph',
    local: [
      {
        label: 'Hanlon business parks:',
        text: 'New industrial and office buildings in the Hanlon Creek and Hanlon business parks need office and washroom areas cleaned to occupancy standard.',
      },
      {
        label: 'Downtown fit-outs:',
        text: 'Restaurants and stores in downtown Guelph are often in older buildings, where renovation dust gets into every corner. The rough and final cleans clear it before opening.',
      },
      {
        label: 'New homes:',
        text: 'Builders in the south end need new homes cleaned before the pre-delivery inspection.',
      },
    ],
    faq: [
      {
        q: 'Do you take construction cleaning work in Guelph?',
        a: 'Yes. We take Guelph projects by phase or start to finish, priced with travel included.',
      },
      {
        q: 'Can we book only the final clean?',
        a: 'Yes. Book any single phase, or all of them.',
      },
    ],
  },

  hamilton: {
    intro:
      'We take construction cleaning projects in Hamilton for general contractors, from downtown residential and mixed-use buildings to industrial work near the airport and in Stoney Creek. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Hamilton',
    local: [
      {
        label: 'Downtown residential:',
        text: 'Downtown Hamilton has new mid-rise and tower construction along with older buildings being converted. We clean suites and common areas phase by phase.',
      },
      {
        label: 'Industrial and logistics:',
        text: 'New industrial buildings in Stoney Creek and near the airport need office areas and washrooms cleaned to occupancy standard before handover.',
      },
      {
        label: 'Institutional and housing:',
        text: 'Community housing and institutional projects often have formal deficiency lists at turnover. Our field supervisor works through them in writing with photos.',
      },
    ],
    faq: [
      {
        q: 'Do you take construction cleaning work in Hamilton?',
        a: 'Yes. Hamilton is part of the Golden Horseshoe we serve, and we price Hamilton projects by phase and square foot.',
      },
      {
        q: 'Can you handle a formal deficiency list?',
        a: 'Yes. Deficiencies reported in writing with photos within 24 hours are verified and corrected, and touch-ups after the final clean are billed at the hourly rate in your proposal.',
      },
    ],
  },

  barrie: {
    intro:
      'We take construction cleaning projects in Barrie for general contractors, from new retail in the south end to residential and commercial work downtown. Book any phase, or all four.',
    localHeading: 'Construction cleaning in Barrie',
    local: [
      {
        label: 'South end retail:',
        text: 'Plazas and big-box fit-outs along Mapleview Drive and around Park Place need final cleans timed to opening day.',
      },
      {
        label: 'New homes:',
        text: 'Builders in south Barrie need new homes cleaned before the pre-delivery inspection.',
      },
      {
        label: 'Travel and pricing:',
        text: 'Barrie is outside our everyday area, so we take work here by project, with travel built into your proposal up front.',
      },
    ],
    faq: [
      {
        q: 'Do you travel to Barrie for construction cleaning?',
        a: 'Yes. We take Barrie projects by phase or start to finish, priced with travel included.',
      },
      {
        q: 'What do you need to quote a Barrie project?',
        a: 'Drawings or an ITB, square footage, the schedule, and a walkthrough if the job needs one.',
      },
    ],
  },
};
