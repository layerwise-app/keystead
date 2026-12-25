import type {
  Cost,
  Energy,
  Feature,
  HomeType,
  Nearby,
  Opening,
  Plan,
  Point,
  Room,
  Side,
  Status
} from '~/lib/types';

/**
 * The 18 sample homes. They are copied into the database once, on the first
 * visit, and edited in the dashboard from then on. Photos are the numbered
 * files in `public/photos/<id>-<n>-<width>.webp`.
 */
export type SeedHome = {
  id: string;
  status: Exclude<Status, 'draft'>;
  title: string;
  type: HomeType;
  price: number;
  summary: string;
  description: string;
  street: string;
  number: string;
  postcode: string;
  hideAddress?: boolean;
  position: Point;
  neighborhood: string;
  bedrooms: number;
  bathrooms: number;
  plotArea?: number;
  yearBuilt: number;
  level: string;
  energy: Energy;
  availableFrom: string;
  features: Feature[];
  costs: Cost[];
  nearby: Nearby[];
  plan: Plan;
  featured?: boolean;
  /** Days before the site was first opened. */
  listedDaysAgo: number;
  closedDaysAgo?: number;
};

/** `u.5:2.4` is an opening 2.4 m wide, halfway along the top wall. */
function openings(value = '', open = false): Opening[] {
  return value
    .split(' ')
    .filter(Boolean)
    .map((part) => {
      const m = /^([urdl])(\.\d+)(o?)(?::([\d.]+))?$/.exec(part);
      if (!m) throw new Error(`Bad opening: ${part}`);
      return {
        side: m[1] as Side,
        at: Number(m[2]),
        ...(m[4] ? { w: Number(m[4]) } : {}),
        ...(open || m[3] ? { open: true } : {})
      };
    });
}

type Extra = {
  win?: string;
  door?: string;
  /** Number of the photo that shows this room. */
  pic?: number;
  floor?: number;
  outdoor?: boolean;
  note?: string;
};

function plan(
  set: string,
  north: number,
  floors: string[],
  rooms: [name: string, x: number, y: number, w: number, d: number, e?: Extra][]
): Plan {
  return {
    north,
    floors,
    rooms: rooms.map(([name, x, y, w, d, e = {}], i): Room => ({
      id: `r${i + 1}`,
      name,
      x,
      y,
      w,
      d,
      floor: e.floor ?? 0,
      windows: openings(e.win),
      doors: openings(e.door),
      ...(e.outdoor ? { outdoor: true } : {}),
      ...(e.note ? { note: e.note } : {}),
      pictureId: e.pic ? `${set}-${e.pic}` : null
    }))
  };
}

const near = (value: string): Nearby[] =>
  value.split('; ').map((part) => {
    const [name, kind, minutes] = part.split(', ');
    return { name: name!, kind: kind!, minutes: Number(minutes) };
  });

const perYear = (label: string, amount: number): Cost => ({
  label,
  amount,
  per: 'year'
});
const perMonth = (label: string, amount: number): Cost => ({
  label,
  amount,
  per: 'month'
});

export const homes: SeedHome[] = [
  {
    id: 'oven-lane-studio',
    status: 'for_rent',
    title: 'Studio over the bakery',
    type: 'studio',
    price: 780,
    summary:
      'One bright room with a five-meter window, a real kitchen, and bread from four in the morning.',
    description:
      'The whole front of this studio is one leaded window with a timber sill deep enough to sit on. A glazed screen divides the bed from the sofa, so the room reads as two without losing the light.\n\nThe kitchen has a proper run of worktop and an island with an oak top. The oven is a compact 45 cm model. The shower room was redone in 2022; it has no window, and the fan is quiet.\n\nThe ovens downstairs start at four. The floor was insulated when the studio was built out and you will hear a hum, not voices. You will also smell bread, every day except Monday, and I have yet to meet a tenant who complained.',
    street: 'Oven Lane',
    number: '6',
    postcode: 'PV1 2HT',
    position: { x: 322, y: 300 },
    neighborhood: 'ropewalk',
    bedrooms: 0,
    bathrooms: 1,
    yearBuilt: 1824,
    level: 'First floor, no lift',
    energy: 'D',
    availableFrom: 'February 1',
    features: ['furnished'],
    costs: [
      perMonth('Service charge', 35),
      perMonth('Electricity and hot water, typical', 58),
      perMonth('Fiber broadband', 24)
    ],
    nearby: near(
      'Oven Lane bakery, Shop, 0; Fish market, Market, 7; Ferry landing, Transport, 12; Physic Garden, Park, 9'
    ),
    plan: plan('oven-lane-studio', 20, ['First floor'], [
      ['Sleeping corner', 0, 0, 2.7, 3.2, { win: 'u.5:2.3', door: 'r.7o:1.6', pic: 1 }],
      ['Sitting corner', 2.7, 0, 3.5, 3.2, { win: 'u.5:3', door: 'd.6o:2.4', pic: 4 }],
      ['Kitchen', 2.1, 3.2, 4.1, 2.5, { door: 'r.8', pic: 2 }],
      ['Shower room', 0, 3.2, 2.1, 2.5, { door: 'r.5' }]
    ]),
    listedDaysAgo: 6
  },
  {
    id: 'drovers-cottage',
    status: 'for_sale',
    title: 'Drovers’ Cottage',
    type: 'cottage',
    price: 318000,
    summary:
      'A small timber and lime cottage with a stove, pine floors and two tree trunks holding up the window wall.',
    description:
      'Drovers slept here on the way to the Port Verrin sheep fair, and the plan has barely changed: one big room for cooking, eating and sitting, one bedroom behind it, and a loft you reach by ladder.\n\nThe main room is the reason to buy. It has windows on three sides, wide pine boards, a low kitchen under a shuttered window and an iron stove that heats the whole house by itself. The two stripped trunks beside the west window are structural and date from the 1931 repair.\n\nThings to know: the lime plaster is meant to be patchy and needs lime, never cement. The roof was reshingled in 2016. There is a septic tank, emptied every second year, and the plot has a public footpath along its north edge.',
    street: 'Drovers Way',
    number: '3',
    postcode: 'PV7 5LN',
    position: { x: 806, y: 272 },
    neighborhood: 'upper-fallow',
    bedrooms: 1,
    bathrooms: 1,
    plotArea: 640,
    yearBuilt: 1868,
    level: 'Single floor with sleeping loft',
    energy: 'E',
    availableFrom: 'By agreement',
    features: ['garden', 'fireplace', 'parking', 'pets', 'step_free'],
    costs: [
      perYear('Property tax', 410),
      perYear('Building insurance', 290),
      perYear('Septic tank, averaged', 85),
      perMonth('Firewood and electricity, typical', 96)
    ],
    nearby: near(
      'Fallow Wood, Walks, 14; School bus stop, Transport, 5; Fallow Lane farm shop, Shop, 18; Harbor by car, Transport, 11'
    ),
    plan: plan('drovers-cottage', -30, ['Ground floor'], [
      ['Kitchen', 0, 0, 4.4, 3.4, { win: 'u.5:1.2', door: 'd.5o:3.6', pic: 2 }],
      ['Dining window', 4.4, 0, 2.8, 3.4, { win: 'u.5:1.2 r.5:1.4', door: 'l.5o:2.8 d.5o:2.2', pic: 3 }],
      ['Stove room', 0, 3.4, 7.2, 3.2, { win: 'l.35:1 l.75:1', door: 'r.8', pic: 4 }],
      ['Bedroom', 0, 6.6, 4.2, 3, { win: 'l.5:1.1', door: 'u.5' }],
      ['Bathroom', 4.2, 6.6, 3, 1.8, { win: 'r.5:.6', door: 'u.3' }],
      ['Log store', 4.2, 8.4, 3, 1.2, { door: 'l.5', pic: 6 }],
      ['Garden terrace', 7.2, 0, 2.8, 6.6, { outdoor: true }]
    ]),
    featured: true,
    listedDaysAgo: 12
  },
  {
    id: 'dye-house-loft',
    status: 'for_sale',
    title: 'Green loft in the Dye House',
    type: 'loft',
    price: 425000,
    summary:
      'Two deep-colored rooms on the third floor of a brick dye works, with iron mesh, stone sills and afternoon sun.',
    description:
      'The last owner restored antique clocks and painted the loft to suit: bottle green in the study, brown lime plaster in the corner room, oxblood on the brick pier between them. It photographs dark. In person, four windows on two sides keep it bright until evening.\n\nThe iron mesh on the west wall held skeins of drying wool and is listed along with the building, so it stays. The second room makes a good bedroom, separated by the pier and a curtain track. If you want a door there, the frame would need consent; I have the officer’s written view that it would be given.\n\nThe kitchen is new, small and behind the pier. Heating is from the shared river-source pump installed in 2021, which is why an 1880s building has a C.',
    street: 'Dye House Lane',
    number: '11, loft 8',
    postcode: 'PV3 1QD',
    position: { x: 446, y: 184 },
    neighborhood: 'weir-end',
    bedrooms: 1,
    bathrooms: 1,
    yearBuilt: 1884,
    level: 'Third floor, goods lift',
    energy: 'C',
    availableFrom: 'March 15',
    features: ['lift', 'workspace', 'pets'],
    costs: [
      perYear('Property tax', 620),
      perMonth('Building charge, includes heat', 214),
      perMonth('Electricity, typical', 41)
    ],
    nearby: near(
      'Weir Meadow, Park, 6; Footbridge swimming place, Outdoors, 9; Millrace café, Café, 3; Tollgate offices, Work, 13'
    ),
    plan: plan('dye-house-loft', 48, ['Third floor'], [
      ['Study', 0, 0, 5.2, 4.6, { win: 'u.7:1.2', door: 'r.75o:1.8', pic: 1 }],
      ['Corner room', 5.2, 0, 5.4, 4.6, { win: 'u.35:1.2 r.4:1.2', door: 'd.3o:1.8', pic: 2 }],
      ['Second room', 0, 4.6, 5.2, 4, { win: 'l.5:1.2', door: 'r.3o:1.6', pic: 3 }],
      ['Kitchen', 5.2, 4.6, 3.2, 4, { door: 'd.5' }],
      ['Bathroom', 8.4, 4.6, 2.2, 4, { win: 'r.5:.8', door: 'l.7' }]
    ]),
    featured: true,
    listedDaysAgo: 19
  },
  {
    id: 'millrace-apartment',
    status: 'for_rent',
    title: 'Sunny mill room on the Millrace',
    type: 'apartment',
    price: 1280,
    summary:
      'A wide open-plan mill floor with a south window, white kitchen and a view upriver to the hills.',
    description:
      'This is half a mill floor kept as one room. The kitchen is at one end, the bed at the other, and between them there is enough space for a big table and a sofa without anyone climbing over anything.\n\nSun comes through the south window from mid-morning and crosses the boards all day. The voile is there for a reason: in August you will use it. The opposite window looks upriver over the trees of Weir Meadow.\n\nOne wall was left as bare plaster after the conversion and has been sealed, so it does not shed. The fitted wardrobes run the full width behind white louvred doors. The river is directly below, which means a cool building and, on some evenings, rowers.',
    street: 'Millrace',
    number: '27, apartment 14',
    postcode: 'PV3 1BE',
    position: { x: 482, y: 256 },
    neighborhood: 'weir-end',
    bedrooms: 1,
    bathrooms: 1,
    yearBuilt: 1902,
    level: 'Second floor, lift',
    energy: 'C',
    availableFrom: 'January 20',
    features: ['lift', 'furnished', 'step_free', 'workspace'],
    costs: [
      perMonth('Service charge', 62),
      perMonth('Heat, electricity and water, typical', 88),
      perMonth('Bicycle store', 6)
    ],
    nearby: near(
      'Weir Meadow, Park, 5; Lower basin, Outdoors, 8; Exchange Place shops, Shop, 14; Station, Transport, 24'
    ),
    plan: plan('millrace-apartment', 200, ['Second floor'], [
      ['Sleeping end', 0, 0, 4.4, 5.4, { win: 'u.5:2.8', door: 'r.5o:4.6', pic: 1 }],
      ['Living area', 4.4, 0, 4.2, 5.4, { win: 'u.5:3', door: 'r.5o:4.4', pic: 4 }],
      ['Kitchen', 8.6, 0, 3.4, 5.4, { win: 'u.5:1.2', door: 'd.7', pic: 2 }],
      ['Bathroom', 0, 5.4, 2.6, 2.2, { door: 'u.7' }],
      ['Wardrobes', 2.6, 5.4, 3.6, 1.2, { door: 'u.5' }]
    ]),
    listedDaysAgo: 9
  },
  {
    id: 'assembly-first-floor',
    status: 'for_sale',
    title: 'First floor on Assembly Street',
    type: 'apartment',
    price: 590000,
    summary:
      'The best floor of a 1790s town palace: two bays, original panelling and three-and-a-half-meter ceilings.',
    description:
      'First floors in this row were built for receiving, and this one still has its panelling, its two bays and its height. Both main rooms face the garden side, away from the café tables on the square.\n\nThe drawing room and the garden room open into each other through a curtained passage. Behind them are two bedrooms on the street and a long bathroom. It was replumbed and rewired in 2020 with the panels taken down, numbered and put back.\n\nThe kitchen is the compromise. It is a good one, in what was the servery, but it is narrow and the window looks into the stairwell. Two architects have drawn it into the garden room for past buyers and I can share both drawings.',
    street: 'Assembly Street',
    number: '18, first floor',
    postcode: 'PV2 4RA',
    position: { x: 676, y: 330 },
    neighborhood: 'tollgate',
    bedrooms: 2,
    bathrooms: 1,
    yearBuilt: 1794,
    level: 'First floor, no lift',
    energy: 'D',
    availableFrom: 'April 1',
    features: ['workspace', 'pets'],
    costs: [
      perYear('Property tax', 1180),
      perMonth('Building charge', 145),
      perMonth('Gas and electricity, typical', 162)
    ],
    nearby: near(
      'Assembly Green, Park, 2; Station, Transport, 9; Covered market, Shop, 6; Conservatory of Music, School, 11'
    ),
    plan: plan('assembly-first-floor', 110, ['First floor'], [
      ['Drawing room', 0, 0, 5.8, 5, { win: 'u.72:1.8', door: 'r.8o:1.2', pic: 1 }],
      ['Garden room', 5.8, 0, 5.4, 5, { win: 'u.2:1.6', door: 'd.7', pic: 3 }],
      ['Passage', 0, 5, 11.2, 1.5, { door: 'u.25 l.5', pic: 5 }],
      ['Main bedroom', 0, 6.5, 4.4, 4, { win: 'd.5:1.3', door: 'u.5' }],
      ['Second bedroom', 4.4, 6.5, 3.2, 4, { win: 'd.5:1.3', door: 'u.5' }],
      ['Kitchen', 7.6, 6.5, 1.9, 4, { win: 'd.5:.8', door: 'u.5' }],
      ['Bathroom', 9.5, 6.5, 1.7, 4, { door: 'u.5' }]
    ]),
    listedDaysAgo: 33
  },
  {
    id: 'exchange-place',
    status: 'sold',
    title: 'Panelled apartment on Exchange Place',
    type: 'apartment',
    price: 512000,
    summary:
      'One very large reception room with a fireplace and two balcony doors, sold to an engineer who liked the beam.',
    description:
      'Two rooms were made into one in the 1960s, which left a steel beam across the ceiling and a reception room of almost sixty square meters. We said so in the first line of the listing.\n\nThe moulded panels are original on three walls. The fourth is raw brushed plaster. Both glazed doors open onto a shallow balcony above the square, deep enough for a chair and a coffee.\n\nThe dark boards are laminate and need replacing within a few years. The buyers have already chosen oak.',
    street: 'Exchange Place',
    number: '5, second floor',
    postcode: 'PV2 4DU',
    position: { x: 604, y: 280 },
    neighborhood: 'tollgate',
    bedrooms: 2,
    bathrooms: 2,
    yearBuilt: 1836,
    level: 'Second floor, lift',
    energy: 'D',
    availableFrom: '',
    features: ['outdoor', 'fireplace', 'lift'],
    costs: [
      perYear('Property tax', 1040),
      perMonth('Building charge', 178),
      perMonth('Gas and electricity, typical', 149)
    ],
    nearby: near(
      'Covered market, Shop, 3; Assembly Green, Park, 5; Station, Transport, 14; Millrace café, Café, 11'
    ),
    plan: plan('exchange-place', 15, ['Second floor'], [
      ['Reception room', 0, 0, 9.4, 6.2, { win: 'u.3:1.2 u.75:1.2', door: 'd.8', pic: 1 }],
      ['Main bedroom', 9.4, 0, 3.8, 4.4, { win: 'u.5:1.2', door: 'd.3' }],
      ['Hall', 4.4, 6.2, 5, 1.8, { door: 'd.8', pic: 4 }],
      ['Second bedroom', 0, 6.2, 4.4, 3.4, { win: 'd.5:1.2', door: 'r.2' }],
      ['Kitchen', 9.4, 4.4, 3.8, 3.6, { win: 'r.5:1.2', door: 'l.8' }],
      ['Shower room', 4.4, 8, 2.4, 1.6, { door: 'u.5' }],
      ['Bathroom', 6.8, 8, 2.6, 1.6, { door: 'u.5' }],
      ['Balcony', 0, -1, 9.4, 1, { outdoor: true }]
    ]),
    listedDaysAgo: 60,
    closedDaysAgo: 41
  },
  {
    id: 'fallow-farmhouse',
    status: 'for_sale',
    title: 'Fallow Farmhouse',
    type: 'farmhouse',
    price: 865000,
    summary:
      'A brick and stone farmhouse with a wall of garden windows, five fires and a hectare of its own.',
    description:
      'The oldest wall in this house is now indoors. The stone and the plank door at the end of the garden room were the outside of the 1760 farmhouse until the room was added in 1958, and you still step down as you pass through.\n\nThe garden room faces south-west along its full length and is where everyone ends up. In winter they move to the evening room, which has parquet, low lamps and the better of the two stoves. Upstairs there are four bedrooms, two with working fireplaces, and a washroom that is due for an update.\n\nWhat I’d tell a friend: the bedrooms are warm and the hall is not. The garden is a real commitment, about a day a week from April. The fields around it are let to a neighbor until 2029, and the right of way for his tractor crosses the yard twice a year.',
    street: 'Fallow Lane',
    number: '6',
    postcode: 'PV7 5AA',
    hideAddress: true,
    position: { x: 862, y: 246 },
    neighborhood: 'upper-fallow',
    bedrooms: 4,
    bathrooms: 2,
    plotArea: 10400,
    yearBuilt: 1760,
    level: 'Two floors',
    energy: 'E',
    availableFrom: 'June',
    features: ['garden', 'fireplace', 'parking', 'pets', 'workspace'],
    costs: [
      perYear('Property tax', 1890),
      perYear('Building insurance', 940),
      perYear('Chimneys, well and septic tank', 520),
      perMonth('Oil, wood and electricity, typical', 338)
    ],
    nearby: near(
      'Fallow Wood, Walks, 8; Village school, School, 22; Farm shop, Shop, 16; Harbor by car, Transport, 11'
    ),
    plan: plan('fallow-farmhouse', 135, ['Ground floor', 'First floor'], [
      ['Garden room', 0, 0, 9.6, 5.2, { win: 'u.5:6.4 l.4:1.6', door: 'd.3o:1.2', pic: 2 }],
      ['Evening room', 0, 5.2, 6.4, 5.4, { win: 'l.5:1.6', door: 'r.7', pic: 4 }],
      ['Kitchen', 9.6, 0, 4.8, 5.2, { win: 'u.5:1.6 r.5:1.4', door: 'd.4' }],
      ['Hall and stairs', 6.4, 5.2, 3.2, 5.4, { door: 'd.5 u.8', pic: 3 }],
      ['Study', 9.6, 5.2, 4.8, 3.2, { win: 'r.5:1.2', door: 'l.5' }],
      ['Boot room', 9.6, 8.4, 4.8, 2.2, { win: 'd.7:.8', door: 'l.5 r.5' }],
      ['South bedroom', 0, 0, 5.2, 5.2, { floor: 1, win: 'u.5:1.6', door: 'd.8', pic: 5 }],
      ['Fireplace bedroom', 5.2, 0, 4.4, 5.2, { floor: 1, win: 'u.5:1.6', door: 'd.4', pic: 6 }],
      ['Washroom', 9.6, 0, 4.8, 2.6, { floor: 1, win: 'r.5:.8', door: 'l.9', pic: 7 }],
      ['Bathroom', 9.6, 2.6, 4.8, 2.6, { floor: 1, win: 'r.5:.8', door: 'd.2' }],
      ['Landing', 0, 5.2, 14.4, 1.6, { floor: 1 }],
      ['West bedroom', 0, 6.8, 6.4, 3.8, { floor: 1, win: 'l.5:1.4', door: 'u.6' }],
      ['Small bedroom', 6.4, 6.8, 4.2, 3.8, { floor: 1, win: 'd.5:1.2', door: 'u.5' }]
    ]),
    featured: true,
    listedDaysAgo: 24
  },
  {
    id: 'pebble-road',
    status: 'for_rent',
    title: 'Balcony flat above the bay',
    type: 'apartment',
    price: 1150,
    summary:
      'A furnished upper floor on a granite outcrop, with a deep balcony and the whole bay beyond it.',
    description:
      'You reach this flat by an outside stair up the rock, and the reward is a tiled balcony two and a half meters deep that runs the full width of the room. Two people can eat there with the doors shut behind them.\n\nInside is one large, light room with a proper bed, a chaise, a desk and floor-to-ceiling wardrobes by the door. The kitchenette has a fridge, a microwave, a kettle and one induction plate. People who cook every day should look elsewhere.\n\nIt is let furnished, with the red cushions or without. The owners live below and are away from November to March. No smoking, including on the balcony.',
    street: 'Pebble Road',
    number: '41, upper flat',
    postcode: 'PV5 3GF',
    position: { x: 512, y: 512 },
    neighborhood: 'sandmartin-bay',
    bedrooms: 1,
    bathrooms: 1,
    yearBuilt: 1964,
    level: 'Upper floor, 22 outside steps',
    energy: 'C',
    availableFrom: 'January 10',
    features: ['sea_view', 'outdoor', 'furnished', 'parking'],
    costs: [
      perMonth('Water and waste', 22),
      perMonth('Electricity, typical', 54),
      perMonth('Broadband', 24)
    ],
    nearby: near(
      'Sandmartin beach, Beach, 6; Strand bus stop, Transport, 4; Bay grocery, Shop, 7; West moorings, Outdoors, 12'
    ),
    plan: plan('pebble-road', 170, ['Upper floor'], [
      ['Sleeping side', 0, 0, 4, 4.6, { win: 'u.5:1.4', door: 'r.5o:4', pic: 2 }],
      ['Sitting side', 4, 0, 3.8, 4.6, { win: 'u.4:2.4', door: 'd.7o:2', pic: 5 }],
      ['Entrance', 4.8, 4.6, 3, 2.4, { door: 'r.6', pic: 4 }],
      ['Shower room', 2.4, 4.6, 2.4, 2.4, { win: 'd.5:.6', door: 'r.5' }],
      ['Kitchenette', 0, 4.6, 2.4, 2.4, { door: 'u.5o:1.8', pic: 3 }],
      ['Balcony', 0, -2.5, 7.8, 2.5, { outdoor: true, pic: 1 }]
    ]),
    listedDaysAgo: 4
  },
  {
    id: 'belvedere-villa',
    status: 'under_offer',
    title: 'Ground floor of the Villa Belvedere',
    type: 'apartment',
    price: 1180000,
    summary:
      'The state rooms of a pink stucco villa: a fifteen-meter great room, a vaulted hall and a papered salon.',
    description:
      'The villa was divided in 1987 and this apartment got the rooms worth crossing the city for. You enter through a vaulted, tiled hall with palms in it. White double doors open into a great room with three tall windows onto the terrace.\n\nThe papered sitting room has its 1911 French wallpaper, faded evenly and in good condition, and a triple window onto a glazed loggia. Three bedrooms and two bathrooms are in the old service wing, where the proportions are ordinary and the heating is better.\n\nThe building is listed, inside as well as out. Budget for a specialist whenever you touch plaster, tiles or paper. The roof fund is healthy and the next major work, the terrace balustrade, is already paid for.',
    street: 'Belvedere Road',
    number: '2',
    postcode: 'PV4 1VB',
    hideAddress: true,
    position: { x: 236, y: 168 },
    neighborhood: 'orchard-bank',
    bedrooms: 3,
    bathrooms: 2,
    plotArea: 380,
    yearBuilt: 1889,
    level: 'Raised ground floor',
    energy: 'F',
    availableFrom: 'By agreement',
    features: ['garden', 'outdoor', 'fireplace', 'parking', 'pets'],
    costs: [
      perYear('Property tax', 2640),
      perMonth('Building and garden charge', 420),
      perMonth('Gas and electricity, typical', 395)
    ],
    nearby: near(
      'Physic Garden, Park, 7; Lamp Square, Shop, 12; Quince Street school, School, 9; Fish market, Market, 21'
    ),
    plan: plan('belvedere-villa', 160, ['Raised ground floor'], [
      ['Great room', 0, 0, 12.4, 6.2, { win: 'u.2:1.6 u.5:1.6 u.8:1.6', door: 'd.3', pic: 2 }],
      ['Paper room', 12.4, 0, 5.8, 6.2, { win: 'r.5:2.2', door: 'l.7', pic: 3 }],
      ['Entrance hall', 0, 6.2, 6.6, 4.6, { win: 'l.25:.9 l.75:.9', door: 'l.5', pic: 4 }],
      ['Kitchen', 6.6, 6.2, 4.6, 4.6, { win: 'd.5:1.4', door: 'l.6' }],
      ['Passage', 11.2, 6.2, 7, 1.4, { door: 'l.5' }],
      ['Bedroom one', 11.2, 7.6, 3.6, 3.2, { win: 'd.5:1.2', door: 'u.5' }],
      ['Bedroom two', 14.8, 7.6, 3.4, 3.2, { win: 'd.5:1.2', door: 'u.5' }],
      ['Bedroom three', 11.2, 10.8, 4, 3, { win: 'd.5:1.2', door: 'u.2' }],
      ['Bathroom', 15.2, 10.8, 3, 1.6, { win: 'r.5:.6', door: 'l.5' }],
      ['Second bathroom', 15.2, 12.4, 3, 1.4, { win: 'r.5:.6', door: 'l.5' }],
      ['Terrace', 0, -3.2, 12.4, 3.2, { outdoor: true }],
      ['Loggia', 18.2, .6, 1.8, 5, { outdoor: true, pic: 6 }]
    ]),
    listedDaysAgo: 52
  },
  {
    id: 'tern-close',
    status: 'for_sale',
    title: 'Two-bedroom house on Tern Close',
    type: 'house',
    price: 236000,
    summary:
      'An empty, sound, sunny house ten minutes from the beach, priced for the work it needs.',
    description:
      'Nobody has staged this one. It is empty, clean and dry, with tiled floors throughout, mustard walls and a kitchen from about 1994 in which everything works.\n\nIt is half of a larger house at the end of a quiet drive, divided properly with its own door, meters and title. The front room gets sun from both sides. The two bedrooms are the same size, which settles an argument in some families.\n\nIt needs a new kitchen, new internal doors and paint. I had a builder price it: €21,000 to €26,000. The windows were replaced in 2019 and the boiler in 2021, so the money goes on things you can see.',
    street: 'Tern Close',
    number: '7B',
    postcode: 'PV5 2TC',
    position: { x: 668, y: 522 },
    neighborhood: 'sandmartin-bay',
    bedrooms: 2,
    bathrooms: 1,
    plotArea: 210,
    yearBuilt: 1972,
    level: 'Single floor',
    energy: 'D',
    availableFrom: 'Now',
    features: ['garden', 'parking', 'step_free', 'pets'],
    costs: [
      perYear('Property tax', 380),
      perYear('Building insurance', 240),
      perYear('Shared drive', 60),
      perMonth('Gas and electricity, typical', 104)
    ],
    nearby: near(
      'Sandmartin beach, Beach, 10; Bay primary school, School, 7; Strand bus stop, Transport, 6; Dune Walk, Walks, 8'
    ),
    plan: plan('tern-close', 40, ['Ground floor'], [
      ['Living room', 0, 0, 4.8, 4.2, { win: 'u.18:.7 u.72:.7 l.5:1.3', door: 'u.45', pic: 2 }],
      ['Kitchen', 0, 4.2, 2.8, 3, { win: 'l.5:1.2', door: 'u.6o:1.4', pic: 3 }],
      ['Front bedroom', 4.8, 0, 3.4, 4.2, { win: 'u.5:1.2', door: 'l.8', pic: 5 }],
      ['Back bedroom', 4.8, 4.2, 3.4, 4.2, { win: 'd.5:1.2', door: 'l.2' }],
      ['Hall', 2.8, 4.2, 2, 3, { door: 'd.5', pic: 6 }],
      ['Bathroom', 0, 7.2, 4.8, 1.8, { win: 'l.5:.6' }],
      ['Garden', 0, 9, 8.2, 3, { outdoor: true }]
    ]),
    listedDaysAgo: 16
  },
  {
    id: 'customs-walk',
    status: 'let',
    title: 'Serviced studio on Customs Walk',
    type: 'studio',
    price: 890,
    summary:
      'A quiet former hotel room with everything built in, let to a tenant who has renewed twice.',
    description:
      'The building was a small hotel until 2022, and this studio still behaves like a good one. The bed sits in an alcove between two cupboards, the desk runs along one wall, and blackout curtains close behind the voile.\n\nThere is a kitchen cupboard with a sink, a fridge and two plates behind the grey doors. The shower room is behind frosted glass.\n\nBoth windows face north over the court, so it stays cool and evenly lit all day and never gets direct sun in winter.',
    street: 'Customs Walk',
    number: '12, studio 208',
    postcode: 'PV2 6WL',
    position: { x: 520, y: 440 },
    neighborhood: 'tollgate',
    bedrooms: 0,
    bathrooms: 1,
    yearBuilt: 2009,
    level: 'Second floor, lift',
    energy: 'B',
    availableFrom: '',
    features: ['lift', 'furnished', 'step_free', 'workspace'],
    costs: [
      perMonth('Service charge, includes heat', 70),
      perMonth('Electricity, typical', 28)
    ],
    nearby: near(
      'Tollgate offices, Work, 4; Ferry landing, Transport, 14; Station, Transport, 19; Court café, Café, 1'
    ),
    plan: plan('customs-walk', 0, ['Second floor'], [
      ['Bed alcove', 0, 0, 3.2, 3.6, { win: 'u.5:1.4', door: 'r.5o:3', pic: 1 }],
      ['Desk and chair', 3.2, 0, 3.2, 3.6, { win: 'u.5:1.4', door: 'd.6o:1.2', pic: 5 }],
      ['Entrance', 3.4, 3.6, 3, 2, { door: 'd.6', pic: 4 }],
      ['Shower room', 0, 3.6, 2.2, 2, { door: 'r.5' }],
      ['Kitchen cupboard', 2.2, 3.6, 1.2, 2, { door: 'r.5' }]
    ]),
    listedDaysAgo: 74,
    closedDaysAgo: 66
  },
  {
    id: 'beacon-track',
    status: 'for_sale',
    title: 'Hill house on Beacon Track',
    type: 'house',
    price: 698000,
    summary:
      'A family house facing the water from the top of Upper Fallow, with a terrace you will use from March.',
    description:
      'From the dining table you can see the ferry leave and still have time to finish your coffee and drive down for the next one. The terrace doors run almost the width of the room and the view is protected: the land below belongs to the water board.\n\nThe ground floor is one long run from the kitchen through the sitting area to the table. Three bedrooms are on the floor below, opening onto the garden, so in summer the house stays cool where you sleep.\n\nThe bathroom has its original 1986 corner bath in a color the brochure called champagne. It works. The last 200 meters of track are unsealed and shared with one neighbor, who grades it every spring. There is no fiber on this track yet; a 5G router gives about 90 Mbps.',
    street: 'Beacon Track',
    number: '1',
    postcode: 'PV7 8BT',
    hideAddress: true,
    position: { x: 902, y: 482 },
    neighborhood: 'upper-fallow',
    bedrooms: 3,
    bathrooms: 2,
    plotArea: 1850,
    yearBuilt: 1986,
    level: 'Two floors, entrance on the upper',
    energy: 'D',
    availableFrom: 'May',
    features: ['sea_view', 'outdoor', 'garden', 'fireplace', 'parking', 'workspace'],
    costs: [
      perYear('Property tax', 1320),
      perYear('Building insurance', 610),
      perYear('Track, averaged', 140),
      perMonth('Heat pump and electricity, typical', 156)
    ],
    nearby: near(
      'Beacon viewpoint, Walks, 6; Sandmartin beach by car, Beach, 7; Farm shop by car, Shop, 5; School bus stop, Transport, 13'
    ),
    plan: plan('beacon-track', 185, ['Upper floor', 'Garden floor'], [
      ['Dining and terrace doors', 0, 0, 5.2, 4.8, { win: 'u.5:3.6 l.5:1.8', door: 'r.5o:3.6', pic: 2 }],
      ['Sitting area', 5.2, 0, 4.6, 4.8, { win: 'u.5:1.8', door: 'r.5o:3', pic: 3 }],
      ['Kitchen', 9.8, 0, 3.8, 4.8, { win: 'r.5:1.4', door: 'd.2' }],
      ['Entrance hall', 5.2, 4.8, 5.4, 2.4, { door: 'd.5 u.2' }],
      ['Study', 0, 4.8, 5.2, 2.4, { win: 'l.5:1.2', door: 'r.5' }],
      ['Cloakroom', 10.6, 4.8, 3, 2.4, { win: 'r.5:.6', door: 'l.5' }],
      ['Terrace', 0, -2.8, 9.8, 2.8, { outdoor: true, pic: 1 }],
      ['Main bedroom', 0, 0, 5.2, 4.4, { floor: 1, win: 'u.5:1.8', door: 'd.8' }],
      ['Second bedroom', 5.2, 0, 4, 4.4, { floor: 1, win: 'u.5:1.6', door: 'd.4' }],
      ['Third bedroom', 9.2, 0, 4.4, 4.4, { floor: 1, win: 'u.5:1.6', door: 'd.3' }],
      ['Lower hall', 0, 4.4, 9.2, 1.6, { floor: 1 }],
      ['Bathroom', 9.2, 4.4, 4.4, 2.6, { floor: 1, win: 'r.5:1', door: 'l.3', pic: 4 }]
    ]),
    listedDaysAgo: 28
  },
  {
    id: 'quince-street',
    status: 'sold',
    title: 'The yellow door on Quince Street',
    type: 'townhouse',
    price: 472000,
    summary:
      'A brick terrace with a split-level ground floor and a sunny yard, sold empty in twelve days.',
    description:
      'Behind the best-known door on Quince Street is a house on four half-levels. You come into a living room with a wide window on the yard. The kitchen looks down into it from half a floor up, over a timber rail.\n\nIt was sold empty, with new pale floors and the original wall lamps rewired. The yard wall had damp from a blocked gutter, priced in at €4,000.\n\nThree bedrooms are on the upper half-levels, the smallest just big enough for a single bed and a desk.',
    street: 'Quince Street',
    number: '14',
    postcode: 'PV4 3QS',
    position: { x: 344, y: 66 },
    neighborhood: 'orchard-bank',
    bedrooms: 3,
    bathrooms: 1,
    plotArea: 96,
    yearBuilt: 1847,
    level: 'Four half-levels',
    energy: 'D',
    availableFrom: '',
    features: ['outdoor', 'workspace', 'pets'],
    costs: [
      perYear('Property tax', 790),
      perYear('Building insurance', 310),
      perMonth('Gas and electricity, typical', 138)
    ],
    nearby: near(
      'Quince Street school, School, 2; Physic Garden, Park, 8; Covered market, Shop, 19; Bus for the station, Transport, 3'
    ),
    plan: plan('quince-street', 65, ['Lower levels', 'Upper levels'], [
      ['Living room', 0, 0, 4.8, 5.4, { win: 'u.5:2.6', door: 'r.8', pic: 2 }],
      ['Kitchen, half a floor up', 0, 5.4, 4.8, 4.2, { win: 'd.5:1.4', door: 'u.5o:2', pic: 3 }],
      ['Hall and stairs', 4.8, 0, 2, 9.6, { door: 'u.5', pic: 6 }],
      ['Yard', 0, -3.4, 4.8, 3.4, { outdoor: true }],
      ['Main bedroom', 0, 0, 4.8, 4, { floor: 1, win: 'u.5:1.4', door: 'r.8' }],
      ['Bathroom', 0, 4, 4.8, 2.2, { floor: 1, win: 'l.5:.6', door: 'r.5' }],
      ['Second bedroom', 0, 6.2, 4.8, 3.4, { floor: 1, win: 'd.5:1.4', door: 'r.3' }],
      ['Small bedroom', 4.8, 0, 2, 3.4, { floor: 1, win: 'u.5:.9', door: 'd.5' }],
      ['Landing', 4.8, 3.4, 2, 6.2, { floor: 1 }]
    ]),
    listedDaysAgo: 96,
    closedDaysAgo: 23
  },
  {
    id: 'lampwick-street',
    status: 'for_rent',
    title: 'Terrazzo apartment on Lampwick Street',
    type: 'apartment',
    price: 1650,
    summary:
      'A long furnished apartment with terrazzo floors, a garden door and forty years of good furniture.',
    description:
      'Signora Vascotto lived here from 1983 and furnished it slowly and well. Her family is letting it as it stands: the gilt mirror, the marble-topped sideboard, the leather chairs, the lamp with the fringe. Anything you don’t want can go into store.\n\nThe apartment is one long room with bedrooms off it, on terrazzo that has never been covered. An arched timber door at the end opens to a shared court with a fig tree. It gets morning sun; the sideboard end gets the evening.\n\nThe kitchen is a separate room from 1998 with a gas hob. There is a real larder. Two bedrooms, one bathroom, and a second toilet by the entrance.',
    street: 'Lampwick Street',
    number: '30, ground floor',
    postcode: 'PV1 7LW',
    position: { x: 252, y: 270 },
    neighborhood: 'lantern-hill',
    bedrooms: 2,
    bathrooms: 1,
    yearBuilt: 1871,
    level: 'Ground floor',
    energy: 'E',
    availableFrom: 'March 1',
    features: ['furnished', 'garden', 'step_free', 'pets', 'workspace'],
    costs: [
      perMonth('Service charge', 48),
      perMonth('Gas, electricity and water, typical', 134),
      perMonth('Broadband', 24)
    ],
    nearby: near(
      'Lamp Square, Shop, 3; Lantern Head, Walks, 12; Harbor, Outdoors, 10; Hill primary school, School, 5'
    ),
    plan: plan('lampwick-street', 95, ['Ground floor'], [
      ['Garden end', 0, 0, 5.4, 4.8, { win: 'u.5:2', door: 'd.5o:4', pic: 1 }],
      ['Card table', 5.4, 0, 2.6, 4.8, { win: 'r.5:1', door: 'l.5o:3.6', pic: 4 }],
      ['The long room', 0, 4.8, 5.4, 6, { win: 'l.3:1 l.7:1', door: 'r.8', pic: 2 }],
      ['Main bedroom', 5.4, 4.8, 4, 3.8, { win: 'r.5:1.2', door: 'l.3' }],
      ['Second bedroom', 5.4, 8.6, 4, 3.2, { win: 'r.5:1.2', door: 'l.9' }],
      ['Kitchen', 0, 10.8, 3.2, 3, { win: 'l.5:1.1', door: 'u.6' }],
      ['Hall', 3.2, 10.8, 2.2, 3, { door: 'u.5 d.5' }],
      ['Bathroom', 5.4, 11.8, 4, 2, { win: 'r.5:.6', door: 'l.6' }],
      ['Shared court', 0, -3, 5.4, 3, { outdoor: true }]
    ]),
    listedDaysAgo: 14
  },
  {
    id: 'signal-steps',
    status: 'sold',
    title: 'Blue rooms on Signal Steps',
    type: 'apartment',
    price: 388000,
    summary:
      'Two rooms painted ink and ultramarine at the top of 94 steps, sold by its owner of 38 years.',
    description:
      'Wilhelmina Dray was a scene painter, and her flat shows it. The street room is the color of wet slate. The corner room is pure ultramarine with a wall of gold leaf she laid in 1991 and never quite finished.\n\nThere are windows on three sides, painted boards throughout and a view over the roofs to the harbor light. A new owner could paint it white in a weekend. This one hasn’t.\n\nThe steps are the price. There are 94, no lift is possible, and everything you own has to come up them.',
    street: 'Signal Steps',
    number: '19, top flat',
    postcode: 'PV1 7SG',
    position: { x: 206, y: 322 },
    neighborhood: 'lantern-hill',
    bedrooms: 2,
    bathrooms: 1,
    yearBuilt: 1812,
    level: 'Second floor, no lift',
    energy: 'E',
    availableFrom: '',
    features: ['sea_view', 'workspace'],
    costs: [
      perYear('Property tax', 540),
      perMonth('Building charge', 58),
      perMonth('Gas and electricity, typical', 112)
    ],
    nearby: near(
      'Lamp Square, Shop, 4; Lantern Head, Walks, 6; Old slip, Outdoors, 7; Hill primary school, School, 6'
    ),
    plan: plan('signal-steps', 28, ['Second floor'], [
      ['Corner room', 0, 0, 5.6, 5, { win: 'u.25:1.1 u.7:1.1 l.5:1.1', door: 'r.7o:1.6', pic: 1 }],
      ['Ink room', 5.6, 0, 5, 5, { win: 'r.6:1.2', door: 'd.3:1.4', pic: 2 }],
      ['Hall', 3.2, 5, 4.6, 1.6, { door: 'd.8' }],
      ['Bedroom', 0, 5, 3.2, 3.8, { win: 'l.5:1', door: 'r.2' }],
      ['Small bedroom', 7.8, 5, 2.8, 3.8, { win: 'r.5:1', door: 'l.2' }],
      ['Kitchen', 3.2, 6.6, 2.6, 2.2, { win: 'd.5:.9', door: 'u.5' }],
      ['Bathroom', 5.8, 6.6, 2, 2.2, { win: 'd.5:.5', door: 'u.4' }]
    ]),
    listedDaysAgo: 140,
    closedDaysAgo: 87
  },
  {
    id: 'netmakers-court',
    status: 'for_sale',
    title: 'New top floor at Netmakers Court',
    type: 'apartment',
    price: 342000,
    summary:
      'A finished, unlived-in two-bedroom flat with an enclosed balcony and a bath under the sky.',
    description:
      'The developer fitted this one for himself and then moved to another city. It has never been lived in. The living room has marbled plaster with five glass tiles set into it, and a wall of incised panels hides the cables for a screen.\n\nBoth main rooms open onto an enclosed balcony, which works as a winter garden and as a buffer against the quay. The bathroom is up under the roof slope with a skylight over the bath and a separate walk-in shower.\n\nThe finishes are particular. If you don’t like the leaf-patterned paper, it is one wall and an afternoon. Ventilation, triple glazing and underfloor heating are the parts that cost money, and they are done.',
    street: 'Netmakers Row',
    number: '8, apartment 501',
    postcode: 'PV1 3NM',
    position: { x: 396, y: 352 },
    neighborhood: 'ropewalk',
    bedrooms: 2,
    bathrooms: 1,
    yearBuilt: 2023,
    level: 'Fifth floor, lift',
    energy: 'A',
    availableFrom: 'Now',
    features: ['outdoor', 'lift', 'step_free'],
    costs: [
      perYear('Property tax', 560),
      perMonth('Building charge', 132),
      perMonth('Electricity, all-electric, typical', 61)
    ],
    nearby: near(
      'Fish market, Market, 5; Ferry landing, Transport, 8; Quay grocery, Shop, 2; Bus for the station, Transport, 4'
    ),
    plan: plan('netmakers-court', 210, ['Fifth floor'], [
      ['Living room', 0, 0, 5.6, 4.8, { win: 'u.5:1.8', door: 'd.7', pic: 2 }],
      ['Bedroom', 5.6, 0, 3.8, 4.8, { win: 'u.5:1.8', door: 'd.3', pic: 4 }],
      ['Hall', 2.8, 4.8, 6.6, 1.4, { door: 'r.5' }],
      ['Kitchen', 0, 4.8, 2.8, 3.8, { win: 'l.5:1.2', door: 'u.5o:2' }],
      ['Second bedroom', 2.8, 6.2, 3.4, 2.8, { win: 'd.5:1.2', door: 'u.5' }],
      ['Bathroom', 6.2, 6.2, 3.2, 2.8, { win: 'd.5:.9', door: 'u.4', pic: 6 }],
      ['Enclosed balcony', 0, -1.5, 9.4, 1.5, { outdoor: true }]
    ]),
    listedDaysAgo: 38
  },
  {
    id: 'bracken-lodge',
    status: 'sold',
    title: 'Bracken Lodge',
    type: 'house',
    price: 415000,
    summary:
      'A long brick lodge by the wood, with a covered veranda that doubles the living space for half the year.',
    description:
      'The lodge was built for the forester and is one room deep, so every room sees trees. The veranda has a brick grill built into the chimney breast and looks straight onto the lawn.\n\nInside, a galley kitchen with a breakfast bar opens to a sitting room with sliding doors to the deck. The finishes are plain and hard-wearing: tile, light wood, brick.\n\nThe boundary was the question here. Half the fences belong to the lodge and half to the wood, and the sale included a marked-up plan of which is which.',
    street: 'Drovers Way',
    number: 'Bracken Lodge',
    postcode: 'PV7 5BL',
    position: { x: 842, y: 214 },
    neighborhood: 'upper-fallow',
    bedrooms: 3,
    bathrooms: 1,
    plotArea: 2300,
    yearBuilt: 1956,
    level: 'Single floor',
    energy: 'D',
    availableFrom: '',
    features: ['garden', 'outdoor', 'fireplace', 'parking', 'pets', 'step_free'],
    costs: [
      perYear('Property tax', 720),
      perYear('Building insurance', 420),
      perYear('Septic tank, averaged', 85),
      perMonth('Wood and electricity, typical', 118)
    ],
    nearby: near(
      'Fallow Wood, Walks, 2; School bus stop, Transport, 9; Farm shop, Shop, 20; Harbor by car, Transport, 12'
    ),
    plan: plan('bracken-lodge', 325, ['Ground floor'], [
      ['Kitchen', 0, 0, 4.2, 4.2, { win: 'u.4:1.2', door: 'r.5o:2.6', pic: 3 }],
      ['Sitting room', 4.2, 0, 5.6, 4.2, { win: 'u.7:1.4 d.3:2.2', door: 'r.8', pic: 4 }],
      ['Hall', 9.8, 2.8, 8.4, 1.4, { door: 'd.1' }],
      ['Main bedroom', 9.8, -1.4, 4.4, 4.2, { win: 'u.5:1.4', door: 'd.3' }],
      ['Second bedroom', 14.2, -1.4, 4, 4.2, { win: 'u.5:1.4', door: 'd.3' }],
      ['Third bedroom', 12.6, 4.2, 5.6, 2.8, { win: 'd.5:1.4', door: 'u.5' }],
      ['Bathroom', 9.8, 4.2, 2.8, 2.8, { win: 'd.5:.6', door: 'u.7' }],
      ['Veranda', 0, 4.2, 9.8, 3, { outdoor: true, pic: 2 }]
    ]),
    listedDaysAgo: 162,
    closedDaysAgo: 109
  },
  {
    id: 'the-exchange-tower',
    status: 'let',
    title: 'Corner apartment, Exchange Tower',
    type: 'apartment',
    price: 1950,
    summary:
      'Glass on two sides, a concrete ceiling, and an honest view of the office district.',
    description:
      'This apartment looks at offices. It says so here because the photos make it look like a view of the sea, and the sea is on the other side of the building.\n\nWhat you get instead is light: a corner living room glazed floor to ceiling on two sides, with a raw concrete ceiling and a round column in the middle of it all. The bedroom has a black wall, a full-height window and blinds that close completely.\n\nIt was let furnished, with the grey sofa, the gold table and the plant, which the tenant has agreed to water.',
    street: 'Tollgate Avenue',
    number: '200, apartment 2104',
    postcode: 'PV2 8EX',
    position: { x: 640, y: 424 },
    neighborhood: 'tollgate',
    bedrooms: 1,
    bathrooms: 1,
    yearBuilt: 1974,
    level: '21st floor, lift',
    energy: 'C',
    availableFrom: '',
    features: ['outdoor', 'lift', 'furnished', 'step_free', 'workspace'],
    costs: [
      perMonth('Service charge, includes heat', 160),
      perMonth('Electricity, typical', 46),
      perMonth('Broadband', 24)
    ],
    nearby: near(
      'Station, Transport, 6; Assembly Green, Park, 5; Tower gym, Sport, 0; Covered market, Shop, 11'
    ),
    plan: plan('the-exchange-tower', 300, ['21st floor'], [
      ['Living and dining', 0, 0, 7.2, 5.2, { win: 'u.5:5.6 l.5:4', door: 'd.8', pic: 1 }],
      ['Bedroom', 7.2, 0, 4, 4, { win: 'u.5:3.2', door: 'd.3', pic: 3 }],
      ['Hall', 4.4, 5.2, 2.8, 2.2, { door: 'd.5' }],
      ['Kitchen', 0, 5.2, 4.4, 2.2, { door: 'u.5o:3.4' }],
      ['Bathroom', 7.2, 4, 4, 3.4, { door: 'l.8' }],
      ['Balcony', 1, -1.4, 5.4, 1.4, { outdoor: true }]
    ]),
    listedDaysAgo: 88,
    closedDaysAgo: 58
  }
];

/** Floor area as measured: the indoor rooms added up. */
export const floorArea = (value: Plan) =>
  Math.round(
    value.rooms
      .filter((room) => !room.outdoor)
      .reduce((sum, room) => sum + room.w * room.d, 0)
  );
