import { useProducts } from '../hooks/useProducts';
import { HeroShowcase } from '../components/home/HeroShowcase';
import { UpgradeFinder } from '../components/home/UpgradeFinder';
import { CategoryShowcase } from '../components/home/CategoryShowcase';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { SpotlightBand } from '../components/home/SpotlightBand';
import { ComparePreview } from '../components/home/ComparePreview';
import { EnquiryWorkflow } from '../components/home/EnquiryWorkflow';
import { ResourcesSection } from '../components/home/ResourcesSection';

export function HomePage() {
  const { products, categorySummaries, loading, error, reload } = useProducts();

  return (
    <div>
      <HeroShowcase products={products} />
      <UpgradeFinder categorySummaries={categorySummaries} />
      <CategoryShowcase
        categorySummaries={categorySummaries}
        products={products}
      />
      <FeaturedProducts
        products={products}
        loading={loading}
        error={error}
        onRetry={() => void reload()}
      />
      <SpotlightBand products={products} />
      <ComparePreview products={products} />
      <EnquiryWorkflow />
      <ResourcesSection />
    </div>
  );
}
