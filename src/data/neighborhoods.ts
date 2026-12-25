import type { Neighborhood } from '~/lib/types';
import { photo } from './photos';

/** The seven quarters of Port Verrin. The first five have a guide. */
export const neighborhoods: Neighborhood[] = [
  {
    id: 'lantern-hill',
    slug: 'lantern-hill',
    name: 'Lantern Hill',
    hasGuide: true,
    summary:
      'Painted houses on a steep headland, with the lighthouse at the top and the old slip at the bottom.',
    body: [
      'Lantern Hill was the pilots’ quarter. They needed to see the harbor mouth, so the houses stand one above the other and most have at least one window on the water. The colors are older than the tourism: each family painted its boat and its wall from the same tin.',
      'You park at the foot of Orchard Rise and walk. Signal Steps has 94 of them, and removal firms charge for every one. In return there is no through traffic, and by nine in the evening you can hear the bell buoy.',
      'Lamp Square has a grocer, a pharmacy and two cafés, one of which stays open in winter. The primary school is small and full; put a name down early.'
    ],
    facts: [
      { label: 'On foot to the harbor', value: '9 minutes down, 14 back' },
      { label: 'Parking', value: 'Residents’ permits, €96 a year' },
      { label: 'Typical flat', value: '55 to 95 m², two or three floors up' },
      { label: 'Built', value: 'Mostly 1780 to 1890' }
    ],
    goodFor: 'People who want the sea in the window and don’t own much furniture.',
    thinkTwice:
      'If stairs are a problem now, or might be. Very few homes here are step-free.',
    pictures: [photo('guide-lantern-hill', 1), photo('guide-lantern-hill', 2)]
  },
  {
    id: 'ropewalk',
    slug: 'ropewalk',
    name: 'Ropewalk',
    hasGuide: true,
    summary:
      'The working old town behind the fish market: narrow lanes, ground-floor shops, homes above.',
    body: [
      'Rope was made here in the open, along lanes as long as a ship’s cable. That is why Chandlers Stair runs dead straight for 300 meters and why the buildings on it are so shallow. Rooms are small and well proportioned, with light from the front and the back.',
      'It is the most useful quarter to live in without a car. The market opens at six, the ferry leaves from the end of the street, and the bus for the station stops at the quay.',
      'It is also the noisiest before breakfast. Ice deliveries start at five on market days, which are Tuesday, Thursday and Saturday. Ask me which side a bedroom is on before you fall for the front room.'
    ],
    facts: [
      { label: 'On foot to the station', value: '22 minutes, or 6 by bus' },
      { label: 'Market days', value: 'Tuesday, Thursday, Saturday' },
      { label: 'Typical flat', value: '30 to 70 m²' },
      { label: 'Built', value: '1690 to 1860, some infill since 2015' }
    ],
    goodFor: 'First homes, people without a car, and anyone who cooks.',
    thinkTwice: 'If you sleep lightly. Look at homes on the courtyards first.',
    pictures: [photo('guide-ropewalk', 1), photo('guide-ropewalk', 2)]
  },
  {
    id: 'weir-end',
    slug: 'weir-end',
    name: 'Weir End',
    hasGuide: true,
    summary:
      'Brick mills and dye houses along the Verr, turned into lofts, workshops and a lower basin full of narrowboats.',
    body: [
      'The Verr drove eleven mills here. Nine are standing. The conversions done before 2005 kept the big windows and the iron columns but often skipped the insulation, so compare energy ratings carefully: the same building can hold a C and an F.',
      'The Millrace is the address people know. Dye House Lane, one street back, gets more sun and costs less. Weir Meadow is the garden nobody here has, eight hectares with a swimming place below the footbridge.',
      'The river last came over the quay in 2014. Ground floors on the water side carry a flood note on the deeds, and I’ll show it to you before you ask.'
    ],
    facts: [
      { label: 'On foot to Tollgate offices', value: '12 minutes' },
      { label: 'Ceilings', value: '3.2 to 4.1 m in the mills' },
      { label: 'Typical home', value: '50 to 120 m², open plan' },
      { label: 'Built', value: '1840 to 1910, converted since 1998' }
    ],
    goodFor: 'Tall rooms, big tables, and people who work from home.',
    thinkTwice: 'If you want a front door on the street or a private garden.',
    pictures: [photo('guide-weir-end', 1), photo('guide-weir-end', 2)]
  },
  {
    id: 'sandmartin-bay',
    slug: 'sandmartin-bay',
    name: 'Sandmartin Bay',
    hasGuide: true,
    summary:
      'Low houses behind two kilometers of beach, moorings at the west end and the birds’ cliff at the east.',
    body: [
      'The bay was fields until the tram came in 1921. The tram has gone and the plots it left are generous: most houses here have a drive, a bit of lawn and a line of salt-burnt hedge.',
      'It has two characters. From June to September the Strand is busy until eleven at night. From October it belongs to dog walkers and the forty or so people who swim all year. See a home in both if you can.',
      'Salt is the running cost nobody lists. Budget for repainting the sea side every four years and ask when the windows were last replaced.'
    ],
    facts: [
      { label: 'Beach', value: '2.1 km, sand, lifeguards June to August' },
      { label: 'Bus to the harbor', value: 'Every 12 minutes' },
      { label: 'Typical home', value: 'Two or three bedrooms, one or two floors' },
      { label: 'Built', value: '1921 to 1978' }
    ],
    goodFor: 'Families, swimmers, and people who need to park outside.',
    thinkTwice: 'If you want evenings to be quiet in July.',
    pictures: [photo('guide-sandmartin-bay', 1), photo('guide-sandmartin-bay', 2)]
  },
  {
    id: 'upper-fallow',
    slug: 'upper-fallow',
    name: 'Upper Fallow',
    hasGuide: true,
    summary:
      'Farmland on the edge of the city, with stone walls, a wood, and the last working farms in the parish.',
    body: [
      'Above the ring of Fallow Lane the city stops quite suddenly. The fields are still farmed, mostly barley and sheep, and a covenant from 1974 keeps them that way until at least 2049.',
      'Houses rarely come up. When they do they need reading: wells, septic tanks, shared tracks and rights of way matter more than kitchens. I keep a file on every track up here and who maintains it.',
      'Fallow Wood is open to everyone. The school bus stops at the end of Drovers Way at 7:50, and the nearest shop is 2.4 kilometers downhill.'
    ],
    facts: [
      { label: 'Drive to the harbor', value: '11 minutes' },
      { label: 'Broadband', value: 'Fiber since 2023, except Beacon Track' },
      { label: 'Typical plot', value: '900 m² to 1.4 hectares' },
      { label: 'Built', value: '1740 to 1990' }
    ],
    goodFor: 'Gardens, dogs, and people who like the dark at night.',
    thinkTwice: 'If you don’t drive. The last bus back is at 19:40.',
    pictures: [photo('guide-upper-fallow', 1), photo('guide-upper-fallow', 2)]
  },
  {
    id: 'tollgate',
    slug: 'tollgate',
    name: 'Tollgate',
    hasGuide: false,
    summary:
      'Squares and first-floor apartments around the old toll house, with the office towers behind.',
    body: [],
    facts: [],
    goodFor: '',
    thinkTwice: '',
    pictures: []
  },
  {
    id: 'orchard-bank',
    slug: 'orchard-bank',
    name: 'Orchard Bank',
    hasGuide: false,
    summary:
      'Terraces and a few villas on the slope where the monastery grew its quinces.',
    body: [],
    facts: [],
    goodFor: '',
    thinkTwice: '',
    pictures: []
  }
];
