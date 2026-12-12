import {continueRender, delayRender, staticFile} from 'remotion';

/**
 * Loads Hind Siliguri 600/700 (primary) + Noto Sans Bengali (fallback, variable)
 * from public/fonts and blocks rendering until they are ready, so every frame
 * shapes Bangla conjuncts (যুক্তবর্ণ) and vowel signs with the real font.
 */
const FACES: Array<[string, string, string]> = [
  ['Hind Siliguri', 'fonts/HindSiliguri-SemiBold.ttf', '600'],
  ['Hind Siliguri', 'fonts/HindSiliguri-Bold.ttf', '700'],
  ['Noto Sans Bengali', 'fonts/NotoSansBengali-Variable.ttf', '100 900'],
];

let started = false;
export const loadFonts = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Loading Bangla fonts');
  Promise.all(
    FACES.map(([family, file, weight]) => {
      const face = new FontFace(family, `url(${staticFile(file)}) format('truetype')`, {weight});
      document.fonts.add(face);
      return face.load();
    }),
  )
    .then(() => document.fonts.ready)
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error('Font load failed', e);
      continueRender(handle);
    });
};
