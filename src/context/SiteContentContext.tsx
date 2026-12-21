import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../services/apiClient';
import type { SiteContentData } from '../types/store';

export const DEFAULT_SITE_CONTENT: SiteContentData = {
  hero: {
    headline: 'Source and compare catalogue products in one place.',
    subheadline:
      'Browse the live DigiTech catalogue, filter by category and price, compare up to three items side by side, and submit quotation requests backed by server-verified pricing.',
    primaryCtaLabel: 'Browse catalogue',
    primaryCtaTo: '/products',
    secondaryCtaLabel: 'Request a quote',
    secondaryCtaTo: '/enquiry',
  },
  workflow: {
    heading: 'How quotation requests work',
    subheading:
      'Cart and comparison picks stay in your browser while enquiries and pricing are handled on the server.',
  },
  about: {
    title: 'About DigiTech',
    lead: 'DigiTech is a full-stack product catalogue and quotation request platform powered by React, Express, MongoDB, and Cloudinary. Visitors can browse active listings, compare specifications side by side, and submit verified quotation enquiries.',
    card1Title: 'Managed on the server',
    card1Body:
      'Product records, categories, Cloudinary media assets, quotation totals, and role-protected admin workflows run against the DigiTech API and MongoDB.',
    card2Title: 'Kept in this browser',
    card2Body:
      'Shopping cart quantities, up to three comparison picks, saved items, and submitted reference IDs persist in localStorage between visits.',
    card3Title: 'Quotation-first workflow',
    card3Body:
      'Online card payment is intentionally omitted. Enquiries record immutable line-item snapshots for sales review and quote follow-up.',
  },
  footer: {
    description:
      'Browse the DigiTech product catalogue, compare up to three items side by side, and submit quotation requests backed by live server-side pricing. Cart and comparison selections stay in this browser until submitted.',
    copyrightText: 'DigiTech Catalogue & Quotation Portal.',
    tagline: 'Direct quotation requests · No online card checkout',
  },
};

interface SiteContentContextValue {
  content: SiteContentData;
  loading: boolean;
  setContent: (next: SiteContentData) => void;
  reloadContent: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContentData>(DEFAULT_SITE_CONTENT);
  const [loading, setLoading] = useState(true);

  const reloadContent = useCallback(async () => {
    try {
      const res = await apiRequest<{ content: SiteContentData }>('/content');
      if (res?.content) {
        setContent({
          hero: { ...DEFAULT_SITE_CONTENT.hero, ...(res.content.hero ?? {}) },
          workflow: {
            ...DEFAULT_SITE_CONTENT.workflow,
            ...(res.content.workflow ?? {}),
          },
          about: {
            ...DEFAULT_SITE_CONTENT.about,
            ...(res.content.about ?? {}),
          },
          footer: {
            ...DEFAULT_SITE_CONTENT.footer,
            ...(res.content.footer ?? {}),
          },
          updatedAt: res.content.updatedAt ?? null,
        });
      }
    } catch {
      // Keep default copy if content endpoint is temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadContent();
  }, [reloadContent]);

  const value = useMemo<SiteContentContextValue>(
    () => ({ content, loading, setContent, reloadContent }),
    [content, loading, reloadContent]
  );

  return (
    <SiteContentContext.Provider value={value}>
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentContextValue {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used inside a SiteContentProvider');
  }
  return ctx;
}
