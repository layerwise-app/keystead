import type { PersonRow } from '~/lib/types';

/** Made-up people for /demo. `ago` is in days, `on` is days from today. */
export type DemoPerson = Pick<
  PersonRow,
  'name' | 'kind' | 'email' | 'phone' | 'message' | 'stage' | 'nextStep' | 'details'
> & {
  home: string | null;
  ago: number;
  nextOn?: number;
  viewing?: {
    on: number;
    time: string;
    status: 'requested' | 'confirmed' | 'declined';
    reply?: string;
  };
  notes?: [ago: number, body: string][];
};

export const demoPeople: DemoPerson[] = [
  {
    name: 'Priya Nandakumar',
    kind: 'viewing',
    email: 'priya@mail.example',
    phone: '+351 555 0177',
    message: 'I work nights, so mornings suit me. Is the goods lift running?',
    stage: 'new',
    nextStep: '',
    details: {},
    home: 'dye-house-loft',
    ago: 0,
    viewing: { on: 2, time: '10:30', status: 'requested' }
  },
  {
    name: 'Anselm Okafor-Reyes',
    kind: 'viewing',
    email: 'anselm@mail.example',
    phone: '',
    message: '',
    stage: 'new',
    nextStep: '',
    details: {},
    home: 'fallow-farmhouse',
    ago: 1,
    viewing: { on: 2, time: '14:00', status: 'requested' }
  },
  {
    name: 'Lotte Vermeulen',
    kind: 'viewing',
    email: 'lotte@mail.example',
    phone: '+351 555 0119',
    message: 'My mother is coming along. She uses a stick.',
    stage: 'viewing',
    nextStep: 'Put the ramp out',
    details: {},
    home: 'tern-close',
    ago: 2,
    nextOn: 1,
    viewing: {
      on: 1,
      time: '11:00',
      status: 'confirmed',
      reply: 'There is one step at the door. I’ll bring a ramp.'
    },
    notes: [[1, 'Selling a third-floor flat, needs everything on one level.']]
  },
  {
    name: 'Dov Marchetti',
    kind: 'message',
    email: 'dov@mail.example',
    phone: '',
    message:
      'Does the footpath on the north edge run past the bedroom window, or behind the hedge?',
    stage: 'talking',
    nextStep: 'Send photos of the path',
    details: {},
    home: 'drovers-cottage',
    ago: 3,
    nextOn: 0,
    notes: [[2, 'Has a dog. Path is behind the hedge, 9 m from the wall.']]
  },
  {
    name: 'Greta Solheim',
    kind: 'valuation',
    email: 'greta@mail.example',
    phone: '+351 555 0150',
    message: 'We’re not in a hurry. The roof was done in 2019.',
    stage: 'talking',
    nextStep: 'Visit and measure',
    details: {
      Address: '14 Quince Street',
      Type: 'Townhouse',
      When: 'This year'
    },
    home: null,
    ago: 5,
    nextOn: 4
  },
  {
    name: 'Yusuf Adeyemi',
    kind: 'viewing',
    email: 'yusuf@mail.example',
    phone: '+351 555 0166',
    message: 'Second viewing, with a builder.',
    stage: 'offer',
    nextStep: 'Answer the offer: €572,000',
    details: {},
    home: 'assembly-first-floor',
    ago: 9,
    nextOn: 1,
    viewing: { on: -3, time: '16:30', status: 'confirmed' },
    notes: [
      [2, 'Offered 572, wants the curtains. Owner would take 580.'],
      [3, 'Builder happy with the floor. Asked about the shared roof.']
    ]
  },
  {
    name: 'Clementine Baptiste',
    kind: 'contact',
    email: 'clementine@mail.example',
    phone: '',
    message:
      'I’m looking for a studio with good light to paint in, up to about 900 a month. Do you have anything coming up?',
    stage: 'talking',
    nextStep: 'Call when Oven Lane frees up',
    details: {},
    home: null,
    ago: 12
  },
  {
    name: 'Henrik Vale',
    kind: 'viewing',
    email: 'henrik@mail.example',
    phone: '',
    message: '',
    stage: 'closed',
    nextStep: '',
    details: {},
    home: 'quince-street',
    ago: 30,
    viewing: { on: -26, time: '12:00', status: 'confirmed' },
    notes: [[25, 'Lovely, but wanted a bigger yard.']]
  }
];
