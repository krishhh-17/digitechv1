import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  GitCompareArrows,
  Plus,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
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
    <div className="mx-auto max-w-[1360px] px-5 py-10 sm:px-8">
      <div className="flex flex-col gap-5 border-b border-[#DCE2EA] pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#0077C8]">
            Side-by-Side Matrix · Up to 3 Products
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            Compare Products
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4B5563]">
            Review exact API fields side by side including title, category,
            price, customer rating, and description.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareItems.length < 3 && availableToAdd.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                aria-label="Add product to comparison"
                className="h-10 max-w-[240px] rounded-md border border-[#C3CCD8] bg-white px-3 text-xs text-[#111827] focus:border-[#0077C8] focus:outline-none"
              >
                <option value="">Select product to add…</option>
                {availableToAdd.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title.slice(0, 44)} ({formatCurrency(product.price)})
                  </option>
                ))}
              </select>
              <Button size="sm" disabled={!selectedId} onClick={handleQuickAdd} className="h-10">
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </Button>
            </div>
          )}

          {compareItems.length > 0 && (
            <Button variant="secondary" size="sm" onClick={clearCompare} className="h-10">
              <Trash2 className="h-4 w-4" />
              <span>Clear All</span>
            </Button>
          )}
        </div>
      </div>

      {compareItems.length === 0 ? (
        <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-[#DCE2EA] bg-[#F4F6F9] px-6 py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF5FC] text-[#0077C8]">
            <GitCompareArrows className="h-6 w-6" />
          </div>
          <h2 className="mt-5 font-display text-xl font-bold text-[#111827]">
            No products selected for comparison
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#4B5563]">
            Use the compare icon on any product card or select an item from the
            dropdown above to begin.
          </p>
          <div className="mt-6">
            <ButtonLink to="/products">
              <span>Browse Catalogue</span>
              <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white shadow-sm">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#DCE2EA] bg-[#F4F6F9]">
                <th className="w-44 p-5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                  Attribute
                </th>
                {compareItems.map((product) => (
                  <th key={product.id} className="p-5 align-top">
                    <div className="relative rounded-xl border border-[#DCE2EA] bg-white p-4">
                      <button
                        type="button"
                        onClick={() => removeFromCompare(product.id)}
                        aria-label={`Remove ${product.title}`}
                        className="absolute right-2 top-2 rounded-full p-1 text-[#6B7280] hover:bg-[#F4F6F9] hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <Link to={`/products/${product.id}`}>
                        <StudioImage
                          src={product.image}
                          alt={product.title}
                          className="mx-auto aspect-[4/3] w-full max-w-[180px] rounded-lg p-4"
                        />
                        <p className="mt-3 line-clamp-2 font-display text-sm font-bold text-[#111827] hover:text-[#0077C8]">
                          {product.title}
                        </p>
                      </Link>
                      <Button
                        size="sm"
                        className="mt-3 w-full"
                        onClick={() => addToCart(product, 1)}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        <span>Add to Cart</span>
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEEF3] text-sm">
              <tr>
                <td className="p-5 font-semibold text-[#4B5563]">SKU</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-5 font-mono text-xs text-[#111827]">
                    {formatSkuCode(p.id)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-semibold text-[#4B5563]">Category</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-5 text-[#111827]">
                    {formatCategoryLabel(p.category)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-semibold text-[#4B5563]">Price</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-5 font-mono text-lg font-bold text-[#0077C8]">
                    {formatCurrency(p.price)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-semibold text-[#4B5563]">Rating</td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-5">
                    <span className="inline-flex items-center gap-1 font-mono text-sm">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      <strong className="text-[#111827]">
                        {p.rating.rate.toFixed(1)}
                      </strong>
                      <span className="text-[#6B7280]">({p.rating.count})</span>
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-5 font-semibold text-[#4B5563] align-top">
                  Description
                </td>
                {compareItems.map((p) => (
                  <td key={p.id} className="p-5 text-xs leading-relaxed text-[#4B5563]">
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
