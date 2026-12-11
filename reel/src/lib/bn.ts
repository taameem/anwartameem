const BN = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/** 77276 -> "৭৭,২৭৬" (Indian grouping, Bangla digits). */
export const bnNum = (n: number, grouping = true) => {
  const s = Math.round(n).toString();
  let out = s;
  if (grouping && s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    out = `${rest},${last3}`;
  }
  return out.replace(/\d/g, (d) => BN[+d]);
};

export const bnDigits = (s: string) => s.replace(/\d/g, (d) => BN[+d]);
