import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  GitCompareArrows,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getAllProducts } from '../services/productService';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from '../components/StudioImage';

export function ComparePage() {
  const {
    compareItems,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    addToCart,
  } = useStore();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    let active = true;
    getAllProducts()
      .then((list) => {
        if (active) setAllProducts(list);
      })
      .catch(() => {
        // Non-fatal: users can still compare already-selected items
      });
    return () => {
      active = false;
    };
  }, []);

  const availableToAdd = allProducts.filter(
    (item) => !compareItems.some((c) => c.id === item.id)
  );

  const handleQuickAdd = () => {
    const match = allProducts.find((item) => String(item.id) === selectedId);
    if (match) {
      toggleCompare(match);
      setSelectedId('');
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-5 pt-10 sm:px-8">
      <div className="flex flex-col gap-5 border-b border-[#232834] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#8C96A8]">
            Side-by-side evaluation · Up to 3 API products
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F3F5F8] sm:text-4xl">
            Compare Products
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#B2BAC8]">
            Compare only the fields supplied by Fake Store API (title, category,
            price, rating, and description). No synthetic electrical or
            mechanical specifications are added.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareItems.length < 3 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="compare-picker" className="sr-only">
                Add product to comparison
              </label>
              <select
                id="compare-picker"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-10 max-w-[240px] rounded-md border border-[#232834] bg-[#12151C] px-3 text-xs text-[#F3F5F8] focus:border-[#E5A93B] focus:outline-none cursor-pointer"
              >
                <option value="">Select product to add…</option>
                {availableToAdd.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title.slice(0, 46)} ({formatCurrency(product.price)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!selectedId}
                onClick={handleQuickAdd}
                className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[#E5A93B] px-3.5 text-xs font-semibold text-[#0A0C10] transition-colors hover:bg-[#F0BA52] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          )}

          {compareItems.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#32394A] px-3.5 text-xs font-medium text-[#B2BAC8] transition-colors hover:bg-[#181C25] hover:text-[#F3F5F8] cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear list</span>
            </button>
          )}
        </div>
      </div>

      {compareItems.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-[#232834] bg-[#12151C] px-6 py-24 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-[#232834] bg-[#161A24] text-[#8C96A8]">
            <GitCompareArrows className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-5 font-display text-xl font-semibold text-[#F3F5F8]">
            No products selected for comparison
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#8C96A8]">
            Use the compare icon on any product card in the catalogue or pick an
            item from the dropdown above to compare up to three products side by
            side.
          </p>
          <Link
            to="/products"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-md bg-[#E5A93B] px-5 text-sm font-semibold text-[#0A0C10] hover:bg-[#F0BA52]"
          >
            <span>Browse Catalogue</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-[#232834] bg-[#12151C]">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#232834]">
                <th className="w-44 p-5 align-top text-xs font-medium text-[#8C96A8]">
                  Product ({compareItems.length} / 3)
                </th>
                {compareItems.map((product) => (
                  <th key={product.id} className="w-1/3 p-5 align-top font-normal">
                    <div className="flex flex-col">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs tabular-nums text-[#8C96A8]">
                          {formatSkuCode(product.id)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCompare(product.id)}
                          aria-label={`Remove ${product.title} from comparison`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#232834] text-[#8C96A8] transition-colors hover:border-[#3A4254] hover:text-[#F3F5F8] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <Link
                        to={`/products/${product.id}`}
                        className="overflow-hidden rounded-md"
                      >
                        <StudioImage
                          src={product.image}
                          alt={product.title}
                          className="aspect-[4/3] w-full p-5"
                        />
                      </Link>

                      <Link
                        to={`/products/${product.id}`}
                        className="mt-4 line-clamp-2 font-display text-sm font-semibold leading-snug text-[#F3F5F8] hover:text-[#E5A93B]"
                      >
                        {product.title}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232834] text-sm">
              <tr>
                <td className="p-5 font-medium text-[#8C96A8]">Category</td>
                {compareItems.map((product) => (
                  <td key={product.id} className="p-5 text-[#F3F5F8]">
                    {formatCategoryLabel(product.category)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-[#8C96A8]">Unit Price</td>
                {compareItems.map((product) => {
                  const isLowest =
                    compareItems.length > 1 &&
                    product.price === Math.min(...compareItems.map((p) => p.price));
                  return (
                    <td key={product.id} className="p-5">
                      <span
                        className={`font-mono text-base font-medium tabular-nums ${
                          isLowest ? 'text-[#E5A93B]' : 'text-[#F3F5F8]'
                        }`}
                      >
                        {formatCurrency(product.price)}
                      </span>
                      {isLowest && (
                        <span className="ml-2 text-xs text-[#8C96A8]">
                          Lowest price
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="p-5 font-medium text-[#8C96A8]">Rating</td>
                {compareItems.map((product) => (
                  <td key={product.id} className="p-5">
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#F3F5F8]">
                      <Star
                        className="h-4 w-4 fill-[#E5A93B] text-[#E5A93B]"
                        aria-hidden="true"
                      />
                      {product.rating.rate.toFixed(1)}
                    </span>
                    <span className="ml-2 text-xs text-[#8C96A8]">
                      ({product.rating.count} reviews)
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 align-top font-medium text-[#8C96A8]">
                  Description
                </td>
                {compareItems.map((product) => (
                  <td
                    key={product.id}
                    className="p-5 align-top text-xs leading-relaxed text-[#B2BAC8]"
                  >
                    {product.description}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-medium text-[#8C96A8]">Action</td>
                {compareItems.map((product) => (
                  <td key={product.id} className="p-5">
                    <button
                      type="button"
                      onClick={() => addToCart(product, 1)}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-md bg-[#E5A93B] px-4 text-xs font-semibold text-[#0A0C10] transition-colors hover:bg-[#F0BA52] cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add to Cart</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {compareItems.length === 1 && (
        <p className="mt-4 text-xs text-[#8C96A8]">
          Tip: Add at least one more product using the dropdown above or from
          the catalogue to compare side by side.
        </p>
      )}
    </div>
  );
}
