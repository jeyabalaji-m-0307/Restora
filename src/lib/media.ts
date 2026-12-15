import type { CuisineCategory } from '../types';

export const MEDIA_ASSETS = {
  heroDining: '/src/assets/images/hero_restora_dining_1796883397396.jpg',
  italianTrattoria: '/src/assets/images/cuisine_italian_trattoria_1796883396978.jpg',
  japaneseOmakase: '/src/assets/images/cuisine_japanese_omakase_1796883395964.jpg',
  woodfiredGrill: '/src/assets/images/cuisine_woodfired_grill_1796883397564.jpg',
  artisanBakery: '/src/assets/images/cuisine_artisan_bakery_1796883396315.jpg',
} as const;

export const FEATURED_CUISINES: CuisineCategory[] = [
  {
    id: 'italian',
    slug: 'italian',
    name: 'Italian Trattoria',
    subtitle: 'Handmade pasta, wood-fired pies & cellar wines',
    imageUrl: MEDIA_ASSETS.italianTrattoria,
  },
  {
    id: 'japanese',
    slug: 'japanese',
    name: 'Japanese & Omakase',
    subtitle: 'Chef counters, seasonal nigiri & izakaya plates',
    imageUrl: MEDIA_ASSETS.japaneseOmakase,
  },
  {
    id: 'wood-fired',
    slug: 'wood-fired',
    name: 'Wood-Fired Grill',
    subtitle: 'Live-fire steaks, smoky vegetables & bold sauces',
    imageUrl: MEDIA_ASSETS.woodfiredGrill,
  },
  {
    id: 'bakery-cafe',
    slug: 'bakery-cafe',
    name: 'Artisan Bakery & Café',
    subtitle: 'Laminated pastries, sourdough & specialty brunch',
    imageUrl: MEDIA_ASSETS.artisanBakery,
  },
];

export interface TrendingCategoryItem {
  slug: string;
  label: string;
  iconName:
    | 'flame'
    | 'utensils'
    | 'fish'
    | 'coffee'
    | 'wine'
    | 'leaf'
    | 'soup'
    | 'chef-hat';
}

export const TRENDING_CATEGORIES: TrendingCategoryItem[] = [
  { slug: 'tasting-menu', label: 'Tasting Menus', iconName: 'chef-hat' },
  { slug: 'wood-fired', label: 'Wood-Fired', iconName: 'flame' },
  { slug: 'seafood', label: 'Seafood & Raw Bar', iconName: 'fish' },
  { slug: 'italian', label: 'Handmade Pasta', iconName: 'utensils' },
  { slug: 'wine-bars', label: 'Wine Bars', iconName: 'wine' },
  { slug: 'plant-forward', label: 'Plant-Forward', iconName: 'leaf' },
  { slug: 'ramen-noodles', label: 'Ramen & Broth', iconName: 'soup' },
  { slug: 'bakery-cafe', label: 'Brunch & Café', iconName: 'coffee' },
];

export const POPULAR_CITIES: string[] = [
  'Chennai, Tamil Nadu',
  'Coimbatore, Tamil Nadu',
  'Madurai, Tamil Nadu',
  'Tiruchirappalli, Tamil Nadu',
  'Tirunelveli, Tamil Nadu',
  'Thoothukudi, Tamil Nadu',
  'Bengaluru, Karnataka',
  'Kochi, Kerala',
  'Hyderabad, Telangana',
  'Mumbai, Maharashtra',
  'Goa',
  'New Delhi',
  'Jaipur, Rajasthan',
  'Kolkata, West Bengal',
  'Udaipur, Rajasthan',
];
