import { useProducts } from '../hooks/useProducts';
import { HeroShowcase } from '../components/home/HeroShowcase';
import { UpgradeFinder } from '../components/home/UpgradeFinder';
import { TrustStrip } from '../components/home/TrustStrip';
import { CategoryShowcase } from '../components/home/CategoryShowcase';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { PromoBanners } from '../components/home/PromoBanners';
import { ResourcesSection } from '../components/home/ResourcesSection';

export function HomePage() {
  const { products, categories, loading, error, reload } = useProducts();

  return (
    <div>
      <HeroShowcase products={products} />
      <UpgradeFinder />
      <TrustStrip />
      <CategoryShowcase categories={categories} products={products} />
      <FeaturedProducts
        products={products}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
      <PromoBanners />
      <ResourcesSection />
    </div>
  );
}
