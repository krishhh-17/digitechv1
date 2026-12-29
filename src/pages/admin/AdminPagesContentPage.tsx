import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  getAdminContent,
  updateAdminContent,
} from '../../services/adminService';
import type { SiteContentData, SupportedCurrency } from '../../types/store';
import { formatCurrency, SUPPORTED_CURRENCIES } from '../../utils/storeUtils';
import { Button } from '../../components/ui/Button';

export function AdminPagesContentPage() {
  const { isAdmin } = useAdminAuth();
  const { setContent: syncGlobalContent } = useSiteContent();

  const [form, setForm] = useState<SiteContentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminContent();
      setForm(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load site content.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form || !isAdmin) return;
    setError(null);
    setSavedNotice(null);
    setSaving(true);
    try {
      const updated = await updateAdminContent({
        settings: form.settings ?? { currency: 'USD', exchangeRate: 1 },
        hero: form.hero,
        workflow: form.workflow,
        about: form.about,
        footer: form.footer,
      });
      setForm(updated);
      syncGlobalContent(updated);
      setSavedNotice('Page content saved to MongoDB and synced to storefront.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save site content.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded bg-white" />
        <div className="h-96 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
        <p className="text-sm text-red-700">{error ?? 'Content unavailable.'}</p>
        <Button onClick={() => void load()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            Pages & Content (CMS)
          </h1>
        </div>
        {form.updatedAt && (
          <p className="text-xs text-[#64748B]">
            Last saved: {new Date(form.updatedAt).toLocaleString()}
          </p>
        )}
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <span>{savedNotice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle
            className="h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        {/* Store Currency */}
        <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Store Currency
            </h2>
            <span className="rounded bg-[#EEF6FC] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#0070B8]">
              Preview ($100 base):{' '}
              {formatCurrency(
                100,
                form.settings?.currency ?? 'USD',
                form.settings?.exchangeRate ?? 1
              )}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cms-currency"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Display currency
              </label>
              <select
                id="cms-currency"
                disabled={!isAdmin}
                value={form.settings?.currency ?? 'USD'}
                onChange={(e) => {
                  const nextCode = e.target.value as SupportedCurrency;
                  const preset = SUPPORTED_CURRENCIES.find((c) => c.code === nextCode);
                  setForm({
                    ...form,
                    settings: {
                      currency: nextCode,
                      exchangeRate: preset?.defaultRateFromUsd ?? 1,
                    },
                  });
                }}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="cms-exchange-rate"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Rate per 1 USD
              </label>
              <input
                id="cms-exchange-rate"
                type="number"
                step="0.01"
                min="0.01"
                disabled={!isAdmin || (form.settings?.currency ?? 'USD') === 'USD'}
                value={form.settings?.exchangeRate ?? 1}
                onChange={(e) => {
                  const nextRate = Number(e.target.value);
                  setForm({
                    ...form,
                    settings: {
                      currency: form.settings?.currency ?? 'USD',
                      exchangeRate: Number.isFinite(nextRate) && nextRate > 0 ? nextRate : 1,
                    },
                  });
                }}
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
          </div>
          <p className="text-xs text-[#64748B]">
            Updates formatted prices across the storefront, cart, enquiries, and admin panel immediately after saving. Base product prices in MongoDB stay in USD.
          </p>
        </section>

        {/* Homepage Hero */}
        <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Homepage Hero
          </h2>
          <div>
            <label
              htmlFor="cms-hero-headline"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Headline
            </label>
            <input
              id="cms-hero-headline"
              type="text"
              disabled={!isAdmin}
              value={form.hero.headline}
              onChange={(e) =>
                setForm({
                  ...form,
                  hero: { ...form.hero, headline: e.target.value },
                })
              }
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div>
            <label
              htmlFor="cms-hero-sub"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Subheadline
            </label>
            <textarea
              id="cms-hero-sub"
              rows={2}
              disabled={!isAdmin}
              value={form.hero.subheadline}
              onChange={(e) =>
                setForm({
                  ...form,
                  hero: { ...form.hero, subheadline: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cms-hero-cta1"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Primary CTA label
              </label>
              <input
                id="cms-hero-cta1"
                type="text"
                disabled={!isAdmin}
                value={form.hero.primaryCtaLabel}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: { ...form.hero, primaryCtaLabel: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
            <div>
              <label
                htmlFor="cms-hero-cta1-to"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Primary CTA link
              </label>
              <input
                id="cms-hero-cta1-to"
                type="text"
                disabled={!isAdmin}
                value={form.hero.primaryCtaTo}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: { ...form.hero, primaryCtaTo: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 font-mono text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
            <div>
              <label
                htmlFor="cms-hero-cta2"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Secondary CTA label
              </label>
              <input
                id="cms-hero-cta2"
                type="text"
                disabled={!isAdmin}
                value={form.hero.secondaryCtaLabel}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: { ...form.hero, secondaryCtaLabel: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
            <div>
              <label
                htmlFor="cms-hero-cta2-to"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Secondary CTA link
              </label>
              <input
                id="cms-hero-cta2-to"
                type="text"
                disabled={!isAdmin}
                value={form.hero.secondaryCtaTo}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hero: { ...form.hero, secondaryCtaTo: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 font-mono text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
          </div>
        </section>

        {/* Workflow Band */}
        <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Homepage Workflow Section
          </h2>
          <div>
            <label
              htmlFor="cms-wf-heading"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Heading
            </label>
            <input
              id="cms-wf-heading"
              type="text"
              disabled={!isAdmin}
              value={form.workflow.heading}
              onChange={(e) =>
                setForm({
                  ...form,
                  workflow: { ...form.workflow, heading: e.target.value },
                })
              }
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div>
            <label
              htmlFor="cms-wf-sub"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Subheading
            </label>
            <input
              id="cms-wf-sub"
              type="text"
              disabled={!isAdmin}
              value={form.workflow.subheading}
              onChange={(e) =>
                setForm({
                  ...form,
                  workflow: { ...form.workflow, subheading: e.target.value },
                })
              }
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
        </section>

        {/* About Page */}
        <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            About Page (/about)
          </h2>
          <div>
            <label
              htmlFor="cms-about-title"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Title
            </label>
            <input
              id="cms-about-title"
              type="text"
              disabled={!isAdmin}
              value={form.about.title}
              onChange={(e) =>
                setForm({
                  ...form,
                  about: { ...form.about, title: e.target.value },
                })
              }
              className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div>
            <label
              htmlFor="cms-about-lead"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Lead paragraph
            </label>
            <textarea
              id="cms-about-lead"
              rows={3}
              disabled={!isAdmin}
              value={form.about.lead}
              onChange={(e) =>
                setForm({
                  ...form,
                  about: { ...form.about, lead: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 md:grid-cols-3">
            {([1, 2, 3] as const).map((n) => {
              const titleKey = `card${n}Title` as const;
              const bodyKey = `card${n}Body` as const;
              return (
                <div key={n} className="space-y-2">
                  <label
                    htmlFor={`cms-about-c${n}-title`}
                    className="block text-xs font-semibold text-[#334155]"
                  >
                    Card {n} heading
                  </label>
                  <input
                    id={`cms-about-c${n}-title`}
                    type="text"
                    disabled={!isAdmin}
                    value={form.about[titleKey]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        about: { ...form.about, [titleKey]: e.target.value },
                      })
                    }
                    className="h-9 w-full rounded-md border border-[#CBD5E1] px-2.5 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                  />
                  <label
                    htmlFor={`cms-about-c${n}-body`}
                    className="block text-xs font-semibold text-[#334155]"
                  >
                    Card {n} copy
                  </label>
                  <textarea
                    id={`cms-about-c${n}-body`}
                    rows={3}
                    disabled={!isAdmin}
                    value={form.about[bodyKey]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        about: { ...form.about, [bodyKey]: e.target.value },
                      })
                    }
                    className="w-full rounded-md border border-[#CBD5E1] p-2.5 text-xs text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer */}
        <section className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Footer
          </h2>
          <div>
            <label
              htmlFor="cms-footer-desc"
              className="mb-1.5 block text-sm font-medium text-[#334155]"
            >
              Description
            </label>
            <textarea
              id="cms-footer-desc"
              rows={2}
              disabled={!isAdmin}
              value={form.footer.description}
              onChange={(e) =>
                setForm({
                  ...form,
                  footer: { ...form.footer, description: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#CBD5E1] p-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cms-footer-copy"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Copyright text
              </label>
              <input
                id="cms-footer-copy"
                type="text"
                disabled={!isAdmin}
                value={form.footer.copyrightText}
                onChange={(e) =>
                  setForm({
                    ...form,
                    footer: { ...form.footer, copyrightText: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
            <div>
              <label
                htmlFor="cms-footer-tag"
                className="mb-1.5 block text-sm font-medium text-[#334155]"
              >
                Bottom tagline
              </label>
              <input
                id="cms-footer-tag"
                type="text"
                disabled={!isAdmin}
                value={form.footer.tagline}
                onChange={(e) =>
                  setForm({
                    ...form,
                    footer: { ...form.footer, tagline: e.target.value },
                  })
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
              />
            </div>
          </div>
        </section>

        {isAdmin && (
          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving changes…' : 'Save all page content'}</span>
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
