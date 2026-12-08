export type Place = {
  id: string;
  name: string;
  description: string;
  image: string;
  rating: number;
  price: number;
  priceLevel: number | null;
  address: string;
  categories: string[];
  wolt?: boolean;
};
