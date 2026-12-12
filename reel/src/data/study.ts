/**
 * Facts from: Dainik Amar Desh (Multimedia Desk) report on
 * "Adapting the Minimum Survival Expenditure Index for Bangladesh",
 * commissioned by NAPD (জাতীয় পরিকল্পনা ও উন্নয়ন একাডেমি), led by
 * Prof. Dr. Munshi Naser Ibne Afzal, Dept. of Economics, SUST.
 * 419 families · 8 divisional cities · Sep 2025 – Jun 2026.
 */
export const CITIES = [
  {name: 'ঢাকা', en: 'Dhaka', cost: 77276},
  {name: 'রংপুর', en: 'Rangpur', cost: 44310},
  {name: 'বরিশাল', en: 'Barishal', cost: 42119},
  {name: 'খুলনা', en: 'Khulna', cost: 41270},
  {name: 'চট্টগ্রাম', en: 'Chattogram', cost: 37737},
  {name: 'সিলেট', en: 'Sylhet', cost: 31359},
  {name: 'রাজশাহী', en: 'Rajshahi', cost: 29639},
  {name: 'ময়মনসিংহ', en: 'Mymensingh', cost: 17303},
] as const;

export const DHAKA = 77276;
export const MYMENSINGH = 17303;
export const DIGNIFIED = 80000;
export const RATIO = DHAKA / MYMENSINGH; // ≈ 4.47

export const BREAKDOWN = [
  {label: 'খাবার', pct: 36},
  {label: 'বাসস্থান', pct: 20},
  {label: 'চিকিৎসা', pct: 15},
  {label: 'শিক্ষা', pct: 14},
  {label: 'যাতায়াত', pct: 12},
  {label: 'ইন্টারনেট', pct: 3},
];

export const STUDY = {
  title: 'Adapting the Minimum Survival Expenditure Index for Bangladesh',
  by: 'জাতীয় পরিকল্পনা ও উন্নয়ন একাডেমি (NAPD)',
  lead: 'ড. মুন্সী নাসের ইবনে আফজাল',
  leadRole: 'অধ্যাপক, অর্থনীতি বিভাগ, শাবিপ্রবি (SUST)',
  families: 419,
  cities: 8,
  period: 'সেপ্টেম্বর ২০২৫ – জুন ২০২৬',
  rentedPct: '৬১.৬%',
  rentShare: '৫০–৬৫%',
};
