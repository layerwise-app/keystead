/**
 * Everything an agent changes when they make this site their own.
 * Homes, neighborhoods and client stories start in `src/data/`.
 */
export type KeysteadConfig = {
  brand: { name: string; tagline: string; description: string };
  agent: {
    name: string;
    firstName: string;
    role: string;
    phone: string;
    /** Shown on the site. */
    email: string;
    license: string;
    office: { street: string; city: string; postcode: string; country: string };
    officeHours: string;
    since: number;
  };
  /** Only these addresses can sign in. Codes are never sent to anyone else. */
  ownerEmails: string[];
  /** Where new requests are announced. */
  notifyEmail: string;
  demo: { enabled: boolean };
  city: string;
  locale: string;
  currency: string;
  /** How sizes are shown. They are always stored in square meters. */
  units: 'm2' | 'ft2';
  timeZone: string;
  /** Used to draw the sun over floor plans. */
  latitude: number;
  theme: {
    colors: {
      chalk: string;
      paper: string;
      line: string;
      ink: string;
      inkSoft: string;
      moss: string;
      mossDeep: string;
      mossWash: string;
      brick: string;
      brickWash: string;
      water: string;
    };
    fonts: { display: string; text: string };
  };
  limits: {
    picturesPerHome: number;
    pictureBytes: number;
    pageSize: number;
    compare: number;
    slotMinutes: number;
    /** How far ahead visitors can book. */
    bookingDays: number;
    /** Hours of notice the agent needs before a viewing. */
    noticeHours: number;
    emailsPerDay: number;
    /** Forms one visitor can send in an hour. */
    formsPerHour: number;
    /** How far a hidden address is moved on the map, in meters. */
    blurMeters: [min: number, max: number];
  };
  calculator: {
    depositPercent: number;
    interestPercent: number;
    termYears: number;
    purchaseCostsPercent: number;
    rentDepositMonths: number;
  };
};

export const config: KeysteadConfig = {
  brand: {
    name: 'Keystead',
    tagline: 'Homes in Port Verrin, measured and shown properly',
    description:
      'Rosalind Achterberg sells and lets a small number of homes in Port Verrin. Every one has been measured, drawn and photographed.'
  },
  agent: {
    name: 'Rosalind Achterberg',
    firstName: 'Rosalind',
    role: 'Independent estate agent',
    phone: '+351 555 0142',
    email: 'rosalind@keystead.example',
    license: 'PV-20871',
    office: {
      street: '9 Chandlers Stair',
      city: 'Port Verrin',
      postcode: 'PV1 2AD',
      country: 'PT'
    },
    officeHours: 'Monday to Saturday, 9:00 to 18:00',
    since: 2011
  },
  ownerEmails: ['rosalind@keystead.example'],
  notifyEmail: 'rosalind@keystead.example',
  demo: { enabled: true },
  city: 'Port Verrin',
  locale: 'en-US',
  currency: 'EUR',
  units: 'm2',
  timeZone: 'Europe/Lisbon',
  latitude: 41.2,
  theme: {
    colors: {
      chalk: '#f6f7f4',
      paper: '#ffffff',
      line: '#d3d7d0',
      ink: '#13201f',
      inkSoft: '#55615e',
      moss: '#46603a',
      mossDeep: '#2f4427',
      mossWash: '#e4eadd',
      brick: '#a5412a',
      brickWash: '#f5e4de',
      water: '#dce5e4'
    },
    fonts: {
      display: "'Newsreader Variable', 'Iowan Old Style', Georgia, serif",
      text: "'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif"
    }
  },
  limits: {
    picturesPerHome: 30,
    pictureBytes: 15 * 1024 * 1024,
    pageSize: 8,
    compare: 3,
    slotMinutes: 30,
    bookingDays: 21,
    noticeHours: 12,
    emailsPerDay: 200,
    formsPerHour: 6,
    blurMeters: [110, 220]
  },
  calculator: {
    depositPercent: 20,
    interestPercent: 3.6,
    termYears: 30,
    purchaseCostsPercent: 7.5,
    rentDepositMonths: 2
  }
};
