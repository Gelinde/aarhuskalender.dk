export type ActivityKind = "event" | "activity" | "experience" | "sight";
export type PublishStatus = "draft" | "published" | "archived";
export type CategoryScope = "activity" | "cuisine";
export type SubmissionStatus = "new" | "reviewed" | "added" | "dismissed";

export type Area = {
  id: string;
  slug: string;
  name: string;
  excerpt: string | null;
  body: string | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type VenueTag = {
  id: string;
  slug: string;
  name: string;
};

export type Venue = {
  id: string;
  slug: string;
  name: string;
  address: string;
  postal_code: string | null;
  city: string;
  lat: number | null;
  lng: number | null;
  area_id: string | null;
  area?: Pick<Area, "name" | "slug"> | null;
  website: string | null;
  phone: string | null;
  tags?: VenueTag[];
  created_at: string;
  updated_at: string;
};

export type OpeningHour = {
  weekday: number;
  opens: string | null;
  closes: string | null;
  is_closed: boolean;
};

export type WeeklySlot = {
  weekday: number;
  starts: string | null;
  ends: string | null;
  venue_id?: string | null;
};

export type ActivityVenueOffer = {
  venue_id: string;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  note: string | null;
  meeting_point: string | null;
  source_id: string | null;
  sort_order: number;
};

export const WEEKDAYS: { weekday: number; label: string; key: string }[] = [
  { weekday: 0, label: "Mandag", key: "monday" },
  { weekday: 1, label: "Tirsdag", key: "tuesday" },
  { weekday: 2, label: "Onsdag", key: "wednesday" },
  { weekday: 3, label: "Torsdag", key: "thursday" },
  { weekday: 4, label: "Fredag", key: "friday" },
  { weekday: 5, label: "Lørdag", key: "saturday" },
  { weekday: 6, label: "Søndag", key: "sunday" },
];

export type Activity = {
  id: string;
  slug: string;
  kinds: ActivityKind[];
  status: PublishStatus;
  name: string;
  excerpt: string;
  body: string | null;
  venue_id: string | null;
  source_id: string | null;
  meeting_point: string | null;
  price_amount: number | null;
  is_free: boolean;
  price_from: boolean;
  ticket_url: string | null;
  website: string | null;
  cover_image_url: string;
  featured: boolean;
  featured_order: number | null;
  hero: boolean;
  hero_order: number | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
};

export type ActivityOccurrence = {
  id: string;
  activity_id: string;
  venue_id: string | null;
  starts_at: string;
  ends_at: string | null;
  sold_out: boolean;
  label: string | null;
};

export type Category = {
  id: string;
  scope: CategoryScope;
  slug: string;
  name: string;
  sort_order: number;
};

export type CategoryPage = {
  category_id: string;
  kind: ActivityKind;
  title: string | null;
  description: string | null;
  body: string | null;
  seo_title: string | null;
  seo_description: string | null;
};

export type Restaurant = {
  id: string;
  slug: string;
  status: PublishStatus;
  name: string;
  excerpt: string;
  body: string;
  address: string;
  postal_code: string | null;
  city: string;
  lat: number | null;
  lng: number | null;
  area_id: string | null;
  venue_id: string | null;
  rating: number;
  price_amount: number | null;
  price_level: number | null;
  wolt: boolean;
  wolt_url: string | null;
  visited_on: string | null;
  cover_image_url: string;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  updated_at: string;
};

export type Submission = {
  id: string;
  email: string;
  message: string;
  status: SubmissionStatus;
  created_at: string;
};

export type Source = {
  id: string;
  venue_id: string | null;
  name: string;
  url: string;
  notes: string | null;
  last_checked_at: string | null;
  created_at: string;
};

export const ACTIVITY_KINDS: { value: ActivityKind; label: string }[] = [
  { value: "activity", label: "Aktivitet" },
  { value: "event", label: "Event" },
  { value: "experience", label: "Oplevelse" },
  { value: "sight", label: "Seværdighed" },
];

export const PUBLISH_STATUSES: { value: PublishStatus; label: string }[] = [
  { value: "draft", label: "Kladde" },
  { value: "published", label: "Udgivet" },
  { value: "archived", label: "Arkiveret" },
];

export const SUBMISSION_STATUSES: { value: SubmissionStatus; label: string }[] = [
  { value: "new", label: "Ny" },
  { value: "reviewed", label: "Gennemgået" },
  { value: "added", label: "Tilføjet" },
  { value: "dismissed", label: "Afvist" },
];
