// Page titles and descriptions for search engines, in one place: the Worker writes them into the HTML
// (worker/pages.ts), the static pages use them as metadata, and the client keeps document.title equal.
// Plain data only (no 'use client'), so the Worker and the build can both read it.
export const SITE_URL = 'https://ollolibrary.com';
export type Meta = { title: string; description: string };

export const META = {
  home: {
    title: 'ollo: A unified animated icons and illustrations library',
    description:
      'An icon library with 78,000+ icons in five styles and 5,000+ isometric illustrations, still or animated. Copy the SVG, or download PNG and Lottie. Start free.',
  },
  icons: {
    title: 'Icon library: 78,000+ SVG icons in 5 styles · ollo',
    description: 'Search 78,000+ original icons in Light, Regular, Bold, Fill and Duotone. Recolour, resize and copy the SVG in one click. Light, Regular and Bold are free.',
  },
  animatedIcons: {
    title: 'Animated icons: Lottie, GIF and animated SVG · ollo',
    description: 'Thousands of animated icons that draw, pop, wiggle and pulse. Pick a colour and download as Lottie, .lottie, GIF or animated SVG.',
  },
  illustrations: {
    title: 'Isometric illustrations: 5,000+ in SVG, PNG and Lottie · ollo',
    description: '5,000+ original isometric illustrations in Stroke, Fill and Duotone, still, animated or interactive. Recolour them to your brand and download SVG, PNG or Lottie.',
  },
  animatedIllustrations: {
    title: 'Animated illustrations: isometric SVG and Lottie · ollo',
    description: '5,000+ animated isometric illustrations that loop, follow the pointer or play as you scroll. Recolour them and download animated SVG, PNG or Lottie.',
  },
  pricing: {
    title: 'Pricing: free icons, Pro and Lifetime plans · ollo',
    description: 'Start free with Light, Regular and Bold icons. Every style, illustration and animation with Pro at $19 a year, or Lifetime at $99 once. 7-day refund.',
  },
} satisfies Record<string, Meta>;

export const LEGAL_DESCRIPTION: Record<string, string> = {
  licence: 'What you may do with ollo icons and illustrations on each plan, in personal and commercial work.',
  terms: 'The rules for using the ollo website, Figma plugin and assets.',
  privacy: 'What ollo collects, why we need it, and what you can ask us to do with it.',
  refunds: 'If ollo isn’t right for you, ask for your money back within 7 days of paying.',
};

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const num = (n: number) => n.toLocaleString('en-US');

export const iconMeta = (title: string, tags: string[]): Meta => ({
  title: `${title} icon: SVG, PNG and animated · ollo`,
  description: `${title} icon in Light, Regular, Bold, Fill and Duotone.${tags.length ? ` Also found as ${tags.slice(0, 5).join(', ')}.` : ''} Recolour it and copy the SVG, or download PNG and Lottie.`,
});
export const illustrationMeta = (title: string): Meta => ({
  title: `${cap(title)} illustration: isometric, animated · ollo`,
  description: `${cap(title)}: an isometric illustration in Stroke, Fill and Duotone, still or animated. Recolour it and download SVG, PNG or Lottie.`,
});
/** "Animals" → "Animal icons", "Food & Drink" → "Food & Drink icons". */
export const iconCategoryName = (title: string) => `${title === 'Animals' ? 'Animal' : title} icons`;
export const iconCategoryMeta = (title: string, count: number): Meta => ({
  title: `${iconCategoryName(title)}: ${num(count)} in SVG and Lottie · ollo`,
  description: `${num(count)} ${iconCategoryName(title).toLowerCase().replace(/\bai\b/, 'AI')} in Light, Regular, Bold, Fill and Duotone, still or animated. Recolour, resize and copy the SVG in one click.`,
});
export const illustrationCategoryMeta = (title: string, count: number): Meta => ({
  title: `${title} illustrations: isometric, animated · ollo`,
  description: `${num(count)} isometric ${title.toLowerCase().replace(/\bsaas\b/, 'SaaS')} illustrations in Stroke, Fill and Duotone, still or animated. Recolour them and download SVG, PNG or Lottie.`,
});

/** Categories smaller than this work, but are not put in the sitemap or linked as pages of their own. */
export const MIN_CATEGORY = 20;
