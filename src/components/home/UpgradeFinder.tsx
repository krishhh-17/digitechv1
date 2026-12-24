import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ADVISOR_BUDGETS, ADVISOR_PRIORITIES } from '../../data/advisorData';
import type { CategorySummary } from '../../types/store';
import { Button } from '../ui/Button';

interface UpgradeFinderProps {
  categorySummaries?: CategorySummary[];
}

export function UpgradeFinder({ categorySummaries = [] }: UpgradeFinderProps) {
  const navigate = useNavigate();
  const [category, setCategory] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('rating-desc');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sortBy) params.set('sort', sortBy);
    navigate(`/products?${params.toString()}`);
  };

  return (
    <section
      id="finder"
      aria-labelledby="finder-heading"
      className="border-y border-[#E2E8F0] bg-[#F5F7FA]"
    >
      <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between">
          <h2
            id="finder-heading"
            className="font-display text-xl font-bold text-[#0F172A]"
          >
            Narrow the catalogue
          </h2>
          <p className="text-sm text-[#475569]">
            Pick a category, price limit, and sort order to jump straight to matching items.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="finder-category"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Category
            </label>
            <select
              id="finder-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-[15px] text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            >
              <option value="">All Categories</option>
              {categorySummaries.map((cat) => (
                <option key={cat._id} value={cat.slug}>
                  {cat.name}
                  {typeof cat.productCount === 'number'
                    ? ` (${cat.productCount})`
                    : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="finder-budget"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Price limit
            </label>
            <select
              id="finder-budget"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-[15px] text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            >
              {ADVISOR_BUDGETS.map((opt) => (
                <option key={opt.id} value={opt.max}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="finder-priority"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Sort by
            </label>
            <select
              id="finder-priority"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-11 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-[15px] text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
            >
              {ADVISOR_PRIORITIES.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <Button type="submit" size="md" className="h-11 w-full">
              Show matches
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
