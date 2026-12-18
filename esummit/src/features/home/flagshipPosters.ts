/** Built-in posters for the Home "Flagship events" cards (FlagshipCarousel.tsx). */

/** Every built-in poster is exactly this size (4:3), so all flagship cards match. */
export const POSTER_WIDTH = 1448;
export const POSTER_HEIGHT = 1086;

// Each event's official poster at 1448 x 1086. Posters that were portrait are shown whole in
// the middle, with a blurred copy of themselves filling the sides, so no text is ever cut off.
// Matched by exact slug first, then by series prefix (a new Ramp event gets the Ramp poster).
const FLAGSHIP_POSTERS: { prefix: string; source: number }[] = [
  { prefix: 'esummit27-founders-10', source: require('../../../assets/images/flagship/founders-10.jpg') },
  { prefix: 'esummit27-genisys', source: require('../../../assets/images/flagship/genisys.jpg') },
  { prefix: 'esummit27-ramp-x-cozycare', source: require('../../../assets/images/flagship/ramp-x-cozycare.jpg') },
  { prefix: 'esummit27-ramp-x-kaptaan', source: require('../../../assets/images/flagship/ramp-x-kaptaan.jpg') },
  { prefix: 'esummit27-ramp', source: require('../../../assets/images/flagship/ramp.jpg') },
  { prefix: 'esummit27-catalyst', source: require('../../../assets/images/flagship/catalyst.jpg') },
];

/** The built-in poster for an event slug (exact slug, or `{prefix}-…`), or null. */
export function flagshipPoster(slug: string): number | null {
  const hit =
    FLAGSHIP_POSTERS.find((p) => slug === p.prefix) ??
    FLAGSHIP_POSTERS.find((p) => slug.startsWith(`${p.prefix}-`));
  return hit ? hit.source : null;
}
