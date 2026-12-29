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
import { setActiveCurrency } from '../utils/storeUtils';

export const DEFAULT_SITE_CONTENT: SiteContentData = {
  settings: {
    currency: 'USD',
    exchangeRate: 1,
  },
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
    card3Title: 'Quotation & Razorpay checkout',
    card3Body:
      'Enquiries record immutable line-item snapshots for sales review, quote follow-up, and optional Razorpay payment.',
  },
  footer: {
    description:
      'Browse the DigiTech product catalogue, compare up to three items side by side, and submit quotation requests backed by live server-side pricing. Cart and comparison selections stay in this browser until submitted.',
    copyrightText: 'DigiTech Catalogue & Quotation Portal.',
    tagline: 'Direct quotation requests · Razorpay checkout supported',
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

  const applyContent = useCallback((next: SiteContentData) => {
    const mergedSettings = {
      currency: next.settings?.currency ?? DEFAULT_SITE_CONTENT.settings!.currency,
      exchangeRate:
        next.settings?.exchangeRate ?? DEFAULT_SITE_CONTENT.settings!.exchangeRate,
    };
    setActiveCurrency(mergedSettings.currency, mergedSettings.exchangeRate);
    setContent({
      settings: mergedSettings,
      hero: { ...DEFAULT_SITE_CONTENT.hero, ...(next.hero ?? {}) },
      workflow: {
        ...DEFAULT_SITE_CONTENT.workflow,
        ...(next.workflow ?? {}),
      },
      about: {
        ...DEFAULT_SITE_CONTENT.about,
        ...(next.about ?? {}),
      },
      footer: {
        ...DEFAULT_SITE_CONTENT.footer,
        ...(next.footer ?? {}),
      },
      updatedAt: next.updatedAt ?? null,
    });
  }, []);

  const reloadContent = useCallback(async () => {
    try {
      const res = await apiRequest<{ content: SiteContentData }>('/content');
      if (res?.content) {
        applyContent(res.content);
      }
    } catch {
      // Keep default copy if content endpoint is temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, [applyContent]);

  useEffect(() => {
    void reloadContent();
  }, [reloadContent]);

  const value = useMemo<SiteContentContextValue>(
    () => ({ content, loading, setContent: applyContent, reloadContent }),
    [content, loading, applyContent, reloadContent]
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
