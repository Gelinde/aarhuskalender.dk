export type HeroPoint = {
  lat: number;
  lng: number;
};

export const heroOrigin: HeroPoint = {
  lat: 56.156829859961356,
  lng: 10.206893709321086,
};

export type HeroActivity = {
  id: string;
  title: string;
  date: string;
  lat: number;
  lng: number;
};
