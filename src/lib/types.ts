export const STATUSES = [
  'draft',
  'for_sale',
  'for_rent',
  'under_offer',
  'sold',
  'let'
] as const;
export type Status = (typeof STATUSES)[number];
export type Deal = 'sale' | 'rent';

export const HOME_TYPES = [
  'studio',
  'apartment',
  'loft',
  'townhouse',
  'house',
  'cottage',
  'farmhouse'
] as const;
export type HomeType = (typeof HOME_TYPES)[number];

export const FEATURES = {
  sea_view: 'Sea view',
  outdoor: 'Balcony or terrace',
  garden: 'Garden',
  fireplace: 'Fireplace or stove',
  parking: 'Parking',
  lift: 'Lift',
  step_free: 'Step-free entrance',
  furnished: 'Furnished',
  pets: 'Pets welcome',
  workspace: 'Room to work'
} as const;
export type Feature = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as Feature[];

export const ENERGY = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export type Energy = (typeof ENERGY)[number];

/** A side of the plan as drawn: up, right, down, left. */
export type Side = 'u' | 'r' | 'd' | 'l';
/** `at` is the middle of the opening along that wall, from 0 to 1. */
export type Opening = { side: Side; at: number; w?: number; open?: boolean };

export type Room = {
  id: string;
  name: string;
  /** Position and size on the plan, in meters. */
  x: number;
  y: number;
  w: number;
  d: number;
  floor: number;
  outdoor?: boolean;
  windows: Opening[];
  doors: Opening[];
  note?: string;
  pictureId?: string | null;
};

export type Plan = {
  /** Degrees clockwise from the top of the drawing to true north. */
  north: number;
  floors: string[];
  rooms: Room[];
};

export type Picture = {
  id: string;
  alt: string;
  caption?: string;
  w: number;
  h: number;
  /** `/photos/<id>` for photos in the repo; uploaded ones are served by /media. */
  src: string;
  sizes: number[];
};

/** A picture as the editor arranges it. */
export type PictureRef = { id: string; alt: string; caption?: string };

export type Cost = { label: string; amount: number; per: 'month' | 'year' };
export type Nearby = { name: string; kind: string; minutes: number };
export type Point = { x: number; y: number };

/** Everything the agent edits about a home. */
export type HomeInput = {
  title: string;
  deal: Deal;
  type: HomeType;
  price: number | null;
  summary: string;
  description: string;
  street: string;
  number: string;
  postcode: string;
  hideAddress: boolean;
  position: Point | null;
  neighborhoodId: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area: number | null;
  plotArea: number | null;
  yearBuilt: number | null;
  level: string;
  energy: Energy | null;
  availableFrom: string;
  features: Feature[];
  costs: Cost[];
  nearby: Nearby[];
  plan: Plan;
  pictures: PictureRef[];
  featured: boolean;
};

/** What cards, the map and the comparison need. Safe to send to anyone. */
export type HomeCard = {
  id: string;
  slug: string;
  status: Status;
  deal: Deal;
  type: HomeType;
  title: string;
  summary: string;
  price: number;
  address: string;
  addressHidden: boolean;
  position: Point | null;
  neighborhood: { slug: string; name: string; hasGuide: boolean } | null;
  bedrooms: number;
  bathrooms: number;
  area: number;
  energy: Energy | null;
  features: Feature[];
  cover: Picture | null;
  publishedAt: number | null;
  closedAt: number | null;
};

export type PublicHome = HomeCard & {
  description: string;
  plotArea: number | null;
  yearBuilt: number | null;
  level: string;
  availableFrom: string;
  costs: Cost[];
  nearby: Nearby[];
  plan: Plan;
  pictures: Picture[];
  shareImage: string | null;
  updatedAt: number;
};

export type GuideFact = { label: string; value: string };
export type Neighborhood = {
  id: string;
  slug: string;
  name: string;
  hasGuide: boolean;
  summary: string;
  body: string[];
  facts: GuideFact[];
  goodFor: string;
  thinkTwice: string;
  pictures: Picture[];
};

export const STAGES = [
  'new',
  'talking',
  'viewing',
  'offer',
  'closed'
] as const;
export type Stage = (typeof STAGES)[number];
export type InquiryKind = 'viewing' | 'message' | 'valuation' | 'contact';
export type ViewingStatus = 'requested' | 'confirmed' | 'declined';

export type PersonRow = {
  id: string;
  kind: InquiryKind;
  name: string;
  email: string;
  phone: string;
  message: string;
  stage: Stage;
  nextStep: string;
  nextStepOn: string;
  createdAt: number;
  emailState: string;
  home: { id: string; slug: string; title: string } | null;
  details: Record<string, string>;
  viewing: {
    id: string;
    startsAt: string;
    status: ViewingStatus;
    reply: string;
  } | null;
  notes: { id: string; body: string; createdAt: number }[];
};

export type ListingRow = {
  id: string;
  slug: string;
  title: string;
  status: Status;
  deal: Deal;
  price: number | null;
  neighborhood: string;
  cover: Picture | null;
  publishedAt: number | null;
  closedAt: number | null;
  views: number;
  requests: number;
  hasChanges: boolean;
  updatedAt: number;
};

/** Weekday 0 is Sunday. Times are local to the city, like `10:00`. */
export type Hours = {
  id: string;
  listingId: string | null;
  weekday: number;
  from: string;
  to: string;
};
export type DayOff = {
  id: string;
  listingId: string | null;
  date: string;
  reason: string;
};
