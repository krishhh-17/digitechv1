export interface MegaMenuColumn {
  title: string;
  links: { label: string; to: string; description?: string }[];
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
    id: 'shop',
    label: 'Shop',
    to: '/products',
    megaMenu: {
      featuredTitle: 'Full product catalogue',
      featuredCopy:
        'Filter DigiTech products by category, price range, and rating.',
      featuredCta: 'Browse catalogue',
      featuredTo: '/products',
      columns: [
        {
          title: 'Categories',
          links: [
            { label: 'All products', to: '/products' },
            { label: 'Electronics', to: '/products?category=electronics' },
            { label: 'Jewelery', to: '/products?category=jewelery' },
            { label: "Men's clothing", to: '/products?category=mens-clothing' },
            {
              label: "Women's clothing",
              to: '/products?category=womens-clothing',
            },
          ],
        },
        {
          title: 'Sort & compare',
          links: [
            { label: 'Highest rated', to: '/products?sort=rating-desc' },
            { label: 'Lowest price', to: '/products?sort=price-asc' },
            { label: 'Highest price', to: '/products?sort=price-desc' },
            { label: 'Compare up to three', to: '/compare' },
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
    label: 'Enquiry',
    to: '/enquiry',
  },
  {
    id: 'about',
    label: 'About',
    to: '/about',
  },
];

export const FOOTER_COLUMNS = [
  {
    title: 'Catalogue',
    links: [
      { label: 'All products', to: '/products' },
      { label: 'Electronics', to: '/products?category=electronics' },
      { label: 'Jewelery', to: '/products?category=jewelery' },
      { label: "Men's clothing", to: '/products?category=mens-clothing' },
      { label: "Women's clothing", to: '/products?category=womens-clothing' },
    ],
  },
  {
    title: 'Workflows',
    links: [
      { label: 'Find products', to: '/#finder' },
      { label: 'Compare items', to: '/compare' },
      { label: 'Submit enquiry', to: '/enquiry' },
      { label: 'Platform overview', to: '/about' },
    ],
  },
  {
    title: 'Platform',
    links: [
      { label: 'Admin panel', to: '/admin' },
      { label: 'About DigiTech', to: '/about' },
    ],
  },
];
