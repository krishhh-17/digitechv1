import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Trash2, X } from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useStore } from '../context/StoreContext';
import {
  formatCategoryLabel,
  formatCurrency,
  formatSkuCode,
} from '../utils/storeUtils';
import { StudioImage } from '../components/ui/StudioImage';
import { Button, ButtonLink } from '../components/ui/Button';

export function ComparePage() {
  const {
    compareItems,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    addToCart,
  } = useStore();
  const { products: allProducts } = useProducts();
  const [selectedId, setSelectedId] = useState('');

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
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8">
      <div className="flex flex-col gap-5 border-b border-[#E2E8F0] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Compare products
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareItems.length < 3 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Select item to compare"
                className="h-10 max-w-[240px] rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              >
                <option value="">Select item to add…</option>
                {availableToAdd.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title.length > 42
                      ? `${product.title.slice(0, 42).trimEnd()}…`
                      : product.title}{' '}
                    ({formatCurrency(product.price)})
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                disabled={!selectedId}
                onClick={handleQuickAdd}
                className="h-10"
              >
                Add item
              </Button>
            </div>
          )}

          {compareItems.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={clearCompare}
              className="h-10"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear list</span>
            </Button>
          )}
        </div>
      </div>

      {compareItems.length === 0 ? (
        <div className="mt-12 rounded-lg bg-[#F5F7FA] px-6 py-20 text-center">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            No items selected
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#475569]">
            Choose an item from the menu above or click compare on any product
            in the catalogue.
          </p>
          <div className="mt-6">
            <ButtonLink to="/products">Browse catalogue</ButtonLink>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border-t border-[#E2E8F0]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2E8F0]">
                <th className="w-40 py-6 pr-4 text-sm font-medium text-[#64748B]">
                  Field
                </th>
                {compareItems.map((product) => (
                  <th key={product.id} className="relative py-6 pr-6 align-top">
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      aria-label={`Remove ${product.title}`}
                      className="absolute right-6 top-6 rounded p-1 text-[#64748B] hover:bg-[#F5F7FA] hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <Link to={`/products/${product.id}`} className="block pr-8">
                      <StudioImage
                        src={product.image}
                        alt={product.title}
                        width={400}
                        className="aspect-[4/3] w-full max-w-[200px] rounded-md p-4"
                      />
                      <p className="mt-3 line-clamp-2 max-w-xs font-display text-sm font-bold text-[#0F172A] hover:text-[#0070B8]">
                        {product.title}
                      </p>
                    </Link>
                    <Button
                      size="sm"
                      disabled={
                        typeof product.stockQty === 'number' &&
                        product.stockQty <= 0
                      }
                      className="mt-3"
                      onClick={() => addToCart(product, 1)}
                    >
                      {typeof product.stockQty === 'number' &&
                      product.stockQty <= 0
                        ? 'Out of stock'
                        : 'Add to cart'}
                    </Button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              <tr>
                <td className="py-4 pr-4 text-[#64748B]">SKU</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="py-4 pr-6 tabular-nums text-[#0F172A]">
                    {p.sku ?? formatSkuCode(p.id)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 text-[#64748B]">Category</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="py-4 pr-6 text-[#0F172A]">
                    {formatCategoryLabel(p.category)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 text-[#64748B]">Price</td>
                {compareItems.map((p) => (
                  <td
                    key={p.id}
                    className="py-4 pr-6 text-base font-semibold tabular-nums text-[#0F172A]"
                  >
                    {formatCurrency(p.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 text-[#64748B]">Stock</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="py-4 pr-6 text-[#0F172A]">
                    {typeof p.stockQty === 'number'
                      ? p.stockQty > 0
                        ? `${p.stockQty} in stock`
                        : 'Out of stock'
                      : '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 text-[#64748B]">Rating</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="py-4 pr-6">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                      <strong className="text-[#0F172A]">
                        {p.rating.rate.toFixed(1)}
                      </strong>
                      <span className="text-[#64748B]">({p.rating.count})</span>
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-4 pr-4 align-top text-[#64748B]">
                  Description
                </td>
                {compareItems.map((p) => (
                  <td
                    key={p.id}
                    className="py-4 pr-6 text-sm leading-relaxed text-[#475569]"
                  >
                    {p.description}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
