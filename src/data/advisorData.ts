export const ADVISOR_USE_CASES = [
  { id: 'all', label: 'All Use Cases', category: '' },
  {
    id: 'workstation',
    label: 'Workstation / Electronics',
    category: 'electronics',
  },
  { id: 'accessories', label: 'Executive & Jewelery', category: 'jewelery' },
  { id: 'mens', label: "Men's Apparel & Gear", category: 'mens-clothing' },
  {
    id: 'womens',
    label: "Women's Apparel & Gear",
    category: 'womens-clothing',
  },
];

export const ADVISOR_BUDGETS = [
  { id: 'any', label: 'Any Budget', max: '' },
  { id: 'under-50', label: 'Under $50', max: '50' },
  { id: 'under-150', label: 'Under $150', max: '150' },
  { id: 'under-500', label: 'Under $500', max: '500' },
];

export const ADVISOR_PRIORITIES = [
  { id: 'rating-desc', label: 'Highest Rated First' },
  { id: 'price-asc', label: 'Best Value (Price: Low → High)' },
  { id: 'price-desc', label: 'Premium Tier (Price: High → Low)' },
];
