import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, Search, SlidersHorizontal } from 'lucide-react';
import {
  ADVISOR_BUDGETS,
  ADVISOR_PRIORITIES,
  ADVISOR_USE_CASES,
} from '../../data/advisorData';
import { Button } from '../ui/Button';

export function UpgradeFinder() {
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
      id="upgrade-finder"
      aria-labelledby="upgrade-finder-heading"
      className="relative z-10 mx-auto -mt-10 max-w-[1360px] px-5 sm:px-8"
    >
      <div className="rounded-2xl border border-[#DCE2EA] bg-white p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-3 border-b border-[#EAEEF3] pb-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EBF5FC] text-[#0077C8]">
              <Cpu className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="upgrade-finder-heading"
                className="font-display text-lg font-bold text-[#111827] sm:text-xl"
              >
                Product Advisor & Upgrade Finder
              </h2>
              <p className="text-sm text-[#4B5563]">
                Narrow down compatible selections by use case, budget, and rating priority.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 md:self-auto">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Instant Catalogue Match</span>
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="advisor-category"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4B5563]"
            >
              1. Category / System Type
            </label>
            <select
              id="advisor-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-md border border-[#C3CCD8] bg-[#F4F6F9] px-3 text-sm font-medium text-[#111827] transition-colors focus:border-[#0077C8] focus:bg-white focus:outline-none"
            >
              {ADVISOR_USE_CASES.map((opt) => (
                <option key={opt.id} value={opt.category}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="advisor-budget"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4B5563]"
            >
              2. Target Budget
            </label>
            <select
              id="advisor-budget"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="h-11 w-full rounded-md border border-[#C3CCD8] bg-[#F4F6F9] px-3 text-sm font-medium text-[#111827] transition-colors focus:border-[#0077C8] focus:bg-white focus:outline-none"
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
              htmlFor="advisor-priority"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#4B5563]"
            >
              3. Priority Sort
            </label>
            <select
              id="advisor-priority"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-11 w-full rounded-md border border-[#C3CCD8] bg-[#F4F6F9] px-3 text-sm font-medium text-[#111827] transition-colors focus:border-[#0077C8] focus:bg-white focus:outline-none"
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
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Find Match</span>
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
