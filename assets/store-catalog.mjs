// Public draft catalog shared by the static preview and test account service.
// This module contains no account data, credentials, or payment connection.
import {boutiqueItem} from './boutique-catalog.mjs';
const look = items => ({items, about: items.map(id => boutiqueItem(id).name)});
export const PRODUCTS = Object.freeze({
  gems_40: {name: 'Pocket of gems', cents: 299, gems: 40, days: 0},
  gems_120: {name: 'Pouch of gems', cents: 699, gems: 120, days: 0},
  gems_300: {name: 'Chest of gems', cents: 1499, gems: 300, days: 0},
  vip_30: {name: '30-day VIP pass', cents: 499, gems: 0, days: 30},
  // Sample looks for the test store. Every piece is on the New arrivals shelf for coins too, nothing in
  // them changes how a horse rides, and what is inside is always listed. `items` are ids from
  // boutique-catalog.mjs; `about` is what the shop and any app-store listing should show.
  look_meadow: {name: 'Meadow Flowers look', cents: 199, gems: 0, days: 0,
    ...look(['bq_fit_rose', 'bq_cover_rose', 'bq_trail_petals', 'bq_frame_flowers', 'bq_collar_daisy'])},
  look_starlight: {name: 'Starlight look', cents: 299, gems: 0, days: 0,
    ...look(['bq_fit_plum', 'bq_cover_star', 'bq_back_cape', 'bq_trail_moon', 'bq_collar_star'])},
  look_winter: {name: 'Winter Holiday look', cents: 299, gems: 0, days: 0,
    ...look(['bq_fit_berry', 'bq_cover_bobble', 'bq_scarf_candy', 'bq_trail_snow', 'bq_frame_cabin', 'bq_collar_scarf', 'bq_jump_candy'])},
});
export const REWARDS = Object.freeze({
  vip_week: {name: '7-day VIP pass', gems: 10, days: 7},
  vip_month: {name: '30-day VIP pass', gems: 32, days: 30},
  vip_season: {name: '90-day VIP pass', gems: 80, days: 90},
});
