import type { PackCategory, PackItem, TripType, WeatherVibe } from './types';

/**
 * PackPal on-device demo packing-list generator.
 *
 * Rule-based and honest: it builds a complete categorized list from the
 * trip type, length, party size and weather vibe, with a quantity and a
 * one-line "why" on every item. It never invents a destination fact —
 * the destination only names the list. Used when the live service is
 * not connected; every list it produces is labelled DEMO.
 *
 * Quantities: clothes scale with trip length (capped at 7 days of
 * fresh outfits — laundry exists) and with the number of travelers;
 * shared items (charger, first-aid kit, umbrella) stay at 1.
 */

export interface PackInput {
  destination: string;
  tripType: TripType;
  /** Trip length in days, at least 1. */
  days: number;
  travelers: number;
  weather: WeatherVibe;
}

export type DemoPackItem = Omit<PackItem, 'id' | 'packed'>;

interface Rule {
  name: string;
  category: PackCategory;
  /** Base quantity for one traveler. */
  qty: number;
  /** When true, qty multiplies by travelers; otherwise it is shared. */
  perPerson: boolean;
  why: string;
}

function clothesQty(days: number): number {
  // One fresh outfit per day, capped at 7 — beyond that, plan laundry.
  return Math.min(Math.max(days, 1), 7);
}

const BASE: Rule[] = [
  { name: 'Phone charger', category: 'Tech', qty: 1, perPerson: false, why: 'Your phone is your map, tickets and camera.' },
  { name: 'Power bank', category: 'Tech', qty: 1, perPerson: false, why: 'A dead phone mid-trip strands you without tickets or maps.' },
  { name: 'Wallet with cards and cash', category: 'Essentials', qty: 1, perPerson: false, why: 'Cash still matters for taxis, tips and small shops.' },
  { name: 'House keys', category: 'Essentials', qty: 1, perPerson: false, why: 'The one thing you cannot buy again at the destination.' },
  { name: 'Daily medication', category: 'Essentials', qty: 1, perPerson: false, why: 'Pack a day extra — delays happen.' },
  { name: 'Water bottle', category: 'Essentials', qty: 1, perPerson: true, why: 'Staying hydrated beats buying plastic bottles all day.' },
  { name: 'Toothbrush', category: 'Toiletries', qty: 1, perPerson: true, why: 'Hotels sometimes skip it; yours is always right.' },
  { name: 'Toothpaste', category: 'Toiletries', qty: 1, perPerson: false, why: 'One tube covers the whole party.' },
  { name: 'Deodorant', category: 'Toiletries', qty: 1, perPerson: true, why: 'Small, light, and you will want it by day two.' },
  { name: 'Passport or photo ID', category: 'Documents', qty: 1, perPerson: true, why: 'Needed for check-in, flights and anything official.' },
  { name: 'Tickets and booking confirmations', category: 'Documents', qty: 1, perPerson: false, why: 'Saved offline too, so a dead signal never blocks you.' },
  { name: 'Comfortable underwear', category: 'Clothes', qty: 0, perPerson: true, why: 'One fresh set per day of the trip.' },
  { name: 'Socks', category: 'Clothes', qty: 0, perPerson: true, why: 'One fresh pair per day, plus a spare.' },
  { name: 'Sleepwear', category: 'Clothes', qty: 1, perPerson: true, why: 'You will sleep better in your own.' },
];

const TYPE_RULES: Record<TripType, Rule[]> = {
  beach: [
    { name: 'Swimwear', category: 'Clothes', qty: 2, perPerson: true, why: 'One to wear, one drying — wet swimwear ruins the next morning.' },
    { name: 'T-shirts', category: 'Clothes', qty: 0, perPerson: true, why: 'One fresh shirt per day, light fabrics dry fast.' },
    { name: 'Shorts', category: 'Clothes', qty: 2, perPerson: true, why: 'Light shorts for the beach and the evening walk.' },
    { name: 'Flip flops', category: 'Clothes', qty: 1, perPerson: true, why: 'Sand, pool decks and shared showers.' },
    { name: 'Beach towel', category: 'Essentials', qty: 1, perPerson: true, why: 'Hotel towels rarely leave the hotel.' },
    { name: 'Sunscreen SPF 50', category: 'Toiletries', qty: 1, perPerson: false, why: 'Sunburn on day one ruins the whole trip.' },
    { name: 'Sunglasses', category: 'Essentials', qty: 1, perPerson: true, why: 'Bright sun and glare off the water.' },
    { name: 'Beach bag', category: 'Extras', qty: 1, perPerson: false, why: 'Carries towel, sunscreen and book to the sand in one trip.' },
    { name: 'Waterproof phone pouch', category: 'Tech', qty: 1, perPerson: false, why: 'Photos in the water without risking the phone.' },
    { name: 'After-sun lotion', category: 'Toiletries', qty: 1, perPerson: false, why: 'Skin will thank you after a long day in the sun.' },
  ],
  business: [
    { name: 'Formal shirts', category: 'Clothes', qty: 0, perPerson: true, why: 'One crisp shirt per meeting day.' },
    { name: 'Blazer', category: 'Clothes', qty: 1, perPerson: true, why: 'One good blazer covers every meeting.' },
    { name: 'Smart trousers', category: 'Clothes', qty: 2, perPerson: true, why: 'Two pairs rotate cleanly across the week.' },
    { name: 'Dress shoes', category: 'Clothes', qty: 1, perPerson: true, why: 'Polished shoes finish the outfit.' },
    { name: 'Tie', category: 'Clothes', qty: 2, perPerson: true, why: 'Two ties, two looks, almost no weight.' },
    { name: 'Laptop and charger', category: 'Tech', qty: 1, perPerson: false, why: 'Work travels with you; the charger is not optional.' },
    { name: 'Notebook and pen', category: 'Extras', qty: 1, perPerson: false, why: 'Notes survive a dead battery.' },
    { name: 'Business cards', category: 'Documents', qty: 10, perPerson: false, why: 'Ten cards weigh nothing and open doors.' },
    { name: 'Wrinkle release spray', category: 'Toiletries', qty: 1, perPerson: false, why: 'Shirts crease in a suitcase; this fixes them in a minute.' },
    { name: 'Laundry bag', category: 'Extras', qty: 1, perPerson: false, why: 'Keeps dirty shirts away from clean ones.' },
  ],
  city: [
    { name: 'T-shirts', category: 'Clothes', qty: 0, perPerson: true, why: 'One fresh shirt per day of walking.' },
    { name: 'Comfortable walking shoes', category: 'Clothes', qty: 1, perPerson: true, why: 'City days are 15,000-step days; feet decide the trip.' },
    { name: 'Light jacket', category: 'Clothes', qty: 1, perPerson: true, why: 'Evenings cool down and museums run cold.' },
    { name: 'Day backpack', category: 'Essentials', qty: 1, perPerson: false, why: 'Water, layers and souvenirs in one hands-free bag.' },
    { name: 'Portable charger', category: 'Tech', qty: 1, perPerson: false, why: 'Maps and photos drain a phone by mid-afternoon.' },
    { name: 'Crossbody bag', category: 'Extras', qty: 1, perPerson: false, why: 'Keeps valuables close in crowds.' },
    { name: 'Reusable shopping bag', category: 'Extras', qty: 1, perPerson: false, why: 'Markets and shops charge for bags.' },
    { name: 'Blister plasters', category: 'Toiletries', qty: 1, perPerson: false, why: 'One blister can end a walking day early.' },
    { name: 'City guide or offline map', category: 'Documents', qty: 1, perPerson: false, why: 'Downloaded maps work with no signal underground.' },
  ],
  mountain: [
    { name: 'Hiking boots', category: 'Clothes', qty: 1, perPerson: true, why: 'Ankle support on uneven trails is not optional.' },
    { name: 'Thermal base layers', category: 'Clothes', qty: 2, perPerson: true, why: 'Layers trap warmth better than one thick coat.' },
    { name: 'Warm fleece or jumper', category: 'Clothes', qty: 1, perPerson: true, why: 'Temperatures drop fast after sunset at altitude.' },
    { name: 'Rain shell jacket', category: 'Clothes', qty: 1, perPerson: true, why: 'Mountain weather turns in minutes.' },
    { name: 'Hiking socks', category: 'Clothes', qty: 0, perPerson: true, why: 'Thick socks prevent blisters on long descents.' },
    { name: 'Trail snacks', category: 'Essentials', qty: 3, perPerson: false, why: 'Energy on the trail, when the nearest shop is hours away.' },
    { name: 'First-aid kit', category: 'Essentials', qty: 1, perPerson: false, why: 'Plasters, pain relief and antiseptic for scrapes.' },
    { name: 'Headlamp', category: 'Tech', qty: 1, perPerson: false, why: 'Hands-free light if a hike runs long.' },
    { name: 'Lip balm with SPF', category: 'Toiletries', qty: 1, perPerson: false, why: 'Cold wind and high sun crack lips fast.' },
    { name: 'Reusable water bottle, large', category: 'Essentials', qty: 1, perPerson: true, why: 'Altitude and exercise dehydrate you faster.' },
  ],
  family: [
    { name: 'T-shirts', category: 'Clothes', qty: 0, perPerson: true, why: 'One fresh shirt per day, per person — kids go through two.' },
    { name: 'Spare outfit for the kids', category: 'Clothes', qty: 2, perPerson: false, why: 'Spills happen; a spare outfit saves the day.' },
    { name: 'Snacks for the journey', category: 'Essentials', qty: 4, perPerson: false, why: 'Hungry kids in transit are nobody’s idea of fun.' },
    { name: 'Baby wipes', category: 'Toiletries', qty: 1, perPerson: false, why: 'Hands, faces, seats, tables — one pack does it all.' },
    { name: 'Tablet or coloring books', category: 'Extras', qty: 1, perPerson: false, why: 'Quiet entertainment for waits, queues and flights.' },
    { name: 'First-aid kit', category: 'Essentials', qty: 1, perPerson: false, why: 'Plasters and pain relief sized for the whole family.' },
    { name: 'Sunscreen for kids', category: 'Toiletries', qty: 1, perPerson: false, why: 'Children’s skin burns faster than yours.' },
    { name: 'Comfort toy or blanket', category: 'Extras', qty: 1, perPerson: false, why: 'Familiar comfort helps kids sleep anywhere.' },
    { name: 'Ziplock bags', category: 'Extras', qty: 3, perPerson: false, why: 'Wet clothes, half-eaten snacks, tiny treasures.' },
  ],
};

const WEATHER_RULES: Record<WeatherVibe, Rule[]> = {
  hot: [
    { name: 'Sun hat', category: 'Clothes', qty: 1, perPerson: true, why: 'Shade you can wear.' },
    { name: 'Light breathable layers', category: 'Clothes', qty: 2, perPerson: true, why: 'Loose layers beat heavy ones in the heat.' },
    { name: 'Extra water bottle', category: 'Essentials', qty: 1, perPerson: true, why: 'Heat doubles how much you drink.' },
    { name: 'Sunscreen SPF 50', category: 'Toiletries', qty: 1, perPerson: false, why: 'Reapply every two hours outdoors.' },
  ],
  mild: [
    { name: 'Light jacket', category: 'Clothes', qty: 1, perPerson: true, why: 'Mild days still cool off after dark.' },
    { name: 'Long-sleeve layer', category: 'Clothes', qty: 1, perPerson: true, why: 'One layer covers the cooler hours.' },
  ],
  cold: [
    { name: 'Warm coat', category: 'Clothes', qty: 1, perPerson: true, why: 'Cold trips are miserable without a proper coat.' },
    { name: 'Gloves and scarf', category: 'Clothes', qty: 1, perPerson: true, why: 'Hands and neck lose heat first.' },
    { name: 'Warm hat', category: 'Clothes', qty: 1, perPerson: true, why: 'Most heat escapes through the head.' },
    { name: 'Lip balm', category: 'Toiletries', qty: 1, perPerson: false, why: 'Cold air dries lips out fast.' },
    { name: 'Hand warmers', category: 'Extras', qty: 2, perPerson: false, why: 'Cheap warmth for the coldest hours.' },
  ],
  rainy: [
    { name: 'Umbrella', category: 'Essentials', qty: 1, perPerson: false, why: 'One compact umbrella saves every plan.' },
    { name: 'Waterproof jacket', category: 'Clothes', qty: 1, perPerson: true, why: 'Staying dry beats staying fashionable in rain.' },
    { name: 'Extra socks', category: 'Clothes', qty: 2, perPerson: true, why: 'Wet feet end a day early; dry socks restart it.' },
    { name: 'Waterproof bag cover', category: 'Extras', qty: 1, perPerson: false, why: 'Keeps the day bag and its electronics dry.' },
  ],
};

function applyRule(rule: Rule, days: number, travelers: number): DemoPackItem {
  let qty = rule.qty;
  // qty 0 marks "one per day" rules: clothes and socks scale with trip length.
  if (qty === 0) qty = clothesQty(days) + (rule.name === 'Socks' || rule.name === 'Hiking socks' ? 1 : 0);
  if (rule.perPerson && travelers > 1) qty = qty * travelers;
  return {
    name: rule.name,
    category: rule.category,
    qty: Math.max(1, qty),
    why: rule.why,
    isDemo: true,
  };
}

/**
 * Build a categorized packing list for a trip. Always returns a complete
 * list — an empty or unknown destination still gets the full list for
 * the trip type, because the type, length and weather carry the plan.
 */
export function generatePackList(input: PackInput): DemoPackItem[] {
  const days = Math.max(1, Math.floor(input.days) || 1);
  const travelers = Math.max(1, Math.floor(input.travelers) || 1);
  const typeRules = TYPE_RULES[input.tripType] ?? TYPE_RULES.city;
  const weatherRules = WEATHER_RULES[input.weather] ?? WEATHER_RULES.mild;
  const seen = new Set<string>();
  const items: DemoPackItem[] = [];
  const add = (rule: Rule) => {
    const key = `${rule.category}:${rule.name}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push(applyRule(rule, days, travelers));
  };
  BASE.forEach(add);
  typeRules.forEach(add);
  weatherRules.forEach(add);
  return items;
}
