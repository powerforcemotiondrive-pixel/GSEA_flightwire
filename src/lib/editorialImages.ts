export const EDITORIAL_IMAGES = {
  hero: './src/assets/images/hero_widebody_approach_1795958949338.jpg',
  cockpit: './src/assets/images/card_flight_deck_night_1795958949705.jpg',
  hangar: './src/assets/images/card_hangar_mro_1795958951273.jpg',
  runway: './src/assets/images/card_runway_weather_1795958950404.jpg',
} as const;

export type EditorialImageSlot = keyof typeof EDITORIAL_IMAGES;

export const ALL_EDITORIAL_IMAGE_URLS: string[] = Object.values(EDITORIAL_IMAGES);
