/**
 * Home layout — the section list the Home screen draws.
 *
 * Built from API data by ./derive.ts (there is no layout endpoint). Each
 * section's `type` must be one the app knows how to draw. Parsing is forgiving:
 *   - a section with an unknown `type` or bad fields is dropped, not fatal,
 *     so a bad value never crashes Home;
 *   - duplicate ids keep the first occurrence.
 */

import { z } from 'zod';

/** In-app route ("/speakers") or an https link. Anything else is rejected. */
export function isAllowedActionUrl(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  return /^https:\/\/[^\s]+$/i.test(url);
}

const ActionSchema = z.object({
  label: z.string().min(1).max(30),
  url: z.string().refine(isAllowedActionUrl, 'Must be an in-app path or https URL'),
});
export type SectionAction = z.infer<typeof ActionSchema>;

const isoDate = z.string().datetime({ offset: true });

const base = {
  id: z.string().min(1).max(64),
  /** Hide the section before this instant. */
  visibleFrom: isoDate.optional(),
  /** Hide the section from this instant on. */
  visibleUntil: isoDate.optional(),
};

/** Built-in sections: the server only chooses whether and where they appear. */
const builtIn = (type: 'welcome' | 'quickLinks' | 'upNext' | 'investors' | 'speakers' | 'sponsors' | 'events') =>
  z.object({ ...base, type: z.literal(type) });

const BannerSchema = z.object({
  ...base,
  type: z.literal('banner'),
  title: z.string().min(1).max(80),
  message: z.string().max(240).optional(),
  tone: z.enum(['info', 'success', 'warning', 'danger']).default('info'),
  action: ActionSchema.optional(),
  dismissible: z.boolean().default(false),
});

const CtaSchema = z.object({
  ...base,
  type: z.literal('cta'),
  title: z.string().min(1).max(80),
  subtitle: z.string().max(160).optional(),
  action: ActionSchema,
});

export const HomeSectionSchema = z.discriminatedUnion('type', [
  /** The stage: welcome text plus the countdown bar (until the summit starts). */
  builtIn('welcome'),
  builtIn('quickLinks'),
  builtIn('upNext'),
  builtIn('investors'),
  builtIn('speakers'),
  builtIn('sponsors'),
  /** Two event poster cards + See all, at the bottom of Home. */
  builtIn('events'),
  BannerSchema,
  CtaSchema,
]);
export type HomeSection = z.infer<typeof HomeSectionSchema>;
export type BannerSection = z.infer<typeof BannerSchema>;
export type CtaSection = z.infer<typeof CtaSchema>;

export const HomeLayoutSchema = z
  .object({
    version: z.number().int().optional(),
    sections: z.array(z.unknown()),
  })
  .transform(({ version, sections }) => {
    const seen = new Set<string>();
    const parsed: HomeSection[] = [];
    for (const raw of sections) {
      const result = HomeSectionSchema.safeParse(raw);
      if (!result.success || seen.has(result.data.id)) continue;
      seen.add(result.data.id);
      parsed.push(result.data);
    }
    return { version: version ?? 1, sections: parsed };
  });
export type HomeLayout = z.infer<typeof HomeLayoutSchema>;
