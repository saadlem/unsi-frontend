import { SENDIT_ALL_RATES, type SenditRate } from './sendit-rates.full';

/** Tarifs Sendit (ramassage Casablanca) — source: https://www.sendit.ma/tarifs/ */
export type { SenditRate };

export const SENDIT_SOURCE_URL = 'https://www.sendit.ma/tarifs/';
export const FREE_SHIPPING_THRESHOLD = 600;

export const SENDIT_TIERS = [
  { price: 35, label: 'Livraison standard', hint: '24h – 96h' },
  { price: 39, label: 'Certaines villes', hint: '24h – 96h' },
  { price: 45, label: 'Autres destinations', hint: '24h – 96h' }
] as const;

/** Principales villes pour la page Livraison. */
export const SENDIT_MAIN_RATES: SenditRate[] = [
  { city: 'Casablanca', cityAr: 'الدار البيضاء', price: 35, delay: '24h' },
  { city: 'Mohammedia', cityAr: 'المحمدية', price: 35, delay: '24h – 48h' },
  { city: 'Bouskoura', cityAr: 'بوسكورة', price: 35, delay: '24h' },
  { city: 'Rabat', cityAr: 'الرباط', price: 35, delay: '24h – 48h' },
  { city: 'Salé', cityAr: 'سلا', price: 35, delay: '24h – 48h' },
  { city: 'Témara', cityAr: 'تمارة', price: 35, delay: '24h – 48h' },
  { city: 'Kénitra', cityAr: 'القنيطرة', price: 35, delay: '24h – 48h' },
  { city: 'Marrakech', cityAr: 'مراكش', price: 35, delay: '24h – 48h' },
  { city: 'Fès', cityAr: 'فاس', price: 35, delay: '24h – 48h' },
  { city: 'Meknès', cityAr: 'مكناس', price: 35, delay: '24h – 48h' },
  { city: 'Tanger', cityAr: 'طنجة', price: 35, delay: '24h – 48h' },
  { city: 'Agadir', cityAr: 'أكادير', price: 35, delay: '24h – 48h' },
  { city: 'El Jadida', cityAr: 'الجديدة', price: 35, delay: '24h – 48h' },
  { city: 'Safi', cityAr: 'أسفي', price: 35, delay: '24h – 48h' },
  { city: 'Essaouira', cityAr: 'الصويرة', price: 35, delay: '24h – 72h' },
  { city: 'Settat', cityAr: 'سطات', price: 35, delay: '24h – 72h' },
  { city: 'Berrechid', cityAr: 'برشيد', price: 35, delay: '24h – 48h' },
  { city: 'Beni Mellal', cityAr: 'بني ملال', price: 35, delay: '24h – 48h' },
  { city: 'Oujda', cityAr: 'وجدة', price: 35, delay: '24h – 48h' },
  { city: 'Nador', cityAr: 'الناظور', price: 35, delay: '24h – 48h' },
  { city: 'Tétouan', cityAr: 'تطوان', price: 39, delay: '24h – 48h' },
  { city: 'Chefchaouen', cityAr: 'شفشاون', price: 39, delay: '24h – 48h' },
  { city: 'Ouarzazate', cityAr: 'ورزازات', price: 39, delay: '24h – 72h' },
  { city: 'Laâyoune', cityAr: 'العيون', price: 39, delay: '48h – 96h' },
  { city: 'Dakhla', cityAr: 'الداخلة', price: 39, delay: '48h – 96h' },
  { city: 'Errachidia', cityAr: 'الرشيدية', price: 45, delay: '24h – 72h' },
  { city: 'Ifrane', cityAr: 'إفران', price: 45, delay: '24h – 72h' }
];

export { SENDIT_ALL_RATES };

function normalizeCity(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findSenditRate(city: string, rates: SenditRate[] = SENDIT_ALL_RATES): SenditRate | null {
  const key = normalizeCity(city);
  if (!key) return null;
  const list = Array.isArray(rates) && rates.length ? rates : SENDIT_ALL_RATES;
  return (
    list.find((r) => normalizeCity(r.city) === key) ||
    list.find((r) => normalizeCity(r.cityAr) === key) ||
    list.find((r) => normalizeCity(r.city).includes(key) || key.includes(normalizeCity(r.city))) ||
    null
  );
}

/** Shipping fee for a cart subtotal + destination city. Free from 600 MAD. */
export function calcShipping(city: string, subtotal: number, rates: SenditRate[] = SENDIT_ALL_RATES): number {
  if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
  const rate = findSenditRate(city, rates);
  return rate ? rate.price : 0;
}
