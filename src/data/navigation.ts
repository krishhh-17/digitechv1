export interface MegaMenuColumn {
  title: string;
  links: { label: string; to: string; description?: string; badge?: string }[];
}

export interface NavItem {
  id: string;
  label: string;
  to: string;
  megaMenu?: {
    featuredTitle: string;
    featuredCopy: string;
    featuredCta: string;
    featuredTo: string;
    columns: MegaMenuColumn[];
  };
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    id: 'memory',
    label: 'Memory',
    to: '/products?category=electronics',
    megaMenu: {
      featuredTitle: 'DDR5 Pro & Precision Modules',
      featuredCopy:
        'Built for seamless multitasking, high-bandwidth workflows, and guaranteed system compatibility.',
      featuredCta: 'Shop Electronics',
      featuredTo: '/products?category=electronics',
      columns: [
        {
          title: 'Shop by Category',
          links: [
            { label: 'All Products', to: '/products', description: 'Complete live API catalogue' },
            { label: 'Electronics & Tech', to: '/products?category=electronics', description: 'Drives, monitors & hardware' },
            { label: 'Top Rated Gear', to: '/products?sort=rating-desc', badge: 'Popular' },
          ],
        },
        {
          title: 'Tools & Help',
          links: [
            { label: 'Compare Side by Side', to: '/compare', description: 'Compare up to 3 items' },
            { label: 'Compatibility Guide', to: '/about', description: 'How upgrades work' },
            { label: 'Quotation Basket', to: '/enquiry', description: 'Bulk supply requests' },
          ],
        },
      ],
    },
  },
  {
    id: 'storage',
    label: 'SSDs & Storage',
    to: '/products',
    megaMenu: {
      featuredTitle: 'High-Speed Storage & Supply',
      featuredCopy:
        'Explore reliable drives, enclosures, and curated product selections sourced directly from our live API catalogue.',
      featuredCta: 'Explore Catalogue',
      featuredTo: '/products',
      columns: [
        {
          title: 'Browse Storefront',
          links: [
            { label: 'Electronics', to: '/products?category=electronics' },
            { label: 'Jewelery', to: '/products?category=jewelery' },
            { label: "Men's Clothing", to: "/products?category=men's%20clothing" },
            { label: "Women's Clothing", to: "/products?category=women's%20clothing" },
          ],
        },
        {
          title: 'Quick Filters',
          links: [
            { label: 'Price: Low to High', to: '/products?sort=price-asc' },
            { label: 'Price: High to Low', to: '/products?sort=price-desc' },
            { label: 'Best Reviewed', to: '/products?sort=rating-desc' },
          ],
        },
      ],
    },
  },
  {
    id: 'compare',
    label: 'Compare',
    to: '/compare',
  },
  {
    id: 'enquiry',
    label: 'B2B Enquiry',
    to: '/enquiry',
  },
  {
    id: 'support',
    label: 'Support',
    to: '/about',
  },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Products',
    links: [
      { label: 'All Products', to: '/products' },
      { label: 'Electronics', to: '/products?category=electronics' },
      { label: 'Jewelery', to: '/products?category=jewelery' },
      { label: "Men's Clothing", to: "/products?category=men's%20clothing" },
      { label: "Women's Clothing", to: "/products?category=women's%20clothing" },
    ],
  },
  {
    title: 'Tools & Services',
    links: [
      { label: 'Upgrade Finder', to: '/#upgrade-finder' },
      { label: 'Compare Products', to: '/compare' },
      { label: 'Quotation Enquiry', to: '/enquiry' },
      { label: 'Installation Guides', to: '/about' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'About DigiTech', to: '/about' },
      { label: 'Compatibility FAQs', to: '/about' },
      { label: 'Order & Quote Scope', to: '/enquiry' },
      { label: 'Fake Store API Docs', to: 'https://fakestoreapi.com/docs', external: true },
    ],
  },
];
