export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  primaryCta: { label: string; to: string };
  secondaryCta: { label: string; to: string };
  stats: { label: string; value: string }[];
  preferredCategory?: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'pro-series',
    eyebrow: 'Flagship Performance Line',
    title: 'Speed and reliability engineered for every system.',
    subtitle:
      'Discover precision-selected hardware, compare specs side by side, and build bulk quotation requests in a streamlined Crucial-inspired storefront.',
    primaryCta: { label: 'Shop Electronics', to: '/products?category=electronics' },
    secondaryCta: { label: 'Find Compatible Upgrade', to: '#upgrade-finder' },
    stats: [
      { label: 'Catalogue Source', value: 'Live API' },
      { label: 'Compare Limit', value: 'Up to 3' },
      { label: 'Quote Storage', value: 'Instant Local' },
    ],
    preferredCategory: 'electronics',
  },
  {
    id: 'enterprise-supply',
    eyebrow: 'Business & Bulk Procurement',
    title: 'Streamlined sourcing built for IT & project teams.',
    subtitle:
      'Filter by price band, customer rating, and category. Assemble a quotation basket with custom quantities and generate reference IDs instantly.',
    primaryCta: { label: 'Prepare Enquiry', to: '/enquiry' },
    secondaryCta: { label: 'Browse Full Catalogue', to: '/products' },
    stats: [
      { label: 'Categories', value: 'Dynamic' },
      { label: 'Side-by-Side', value: 'Spec Matrix' },
      { label: 'Response Ready', value: 'Ref IDs' },
    ],
  },
];
