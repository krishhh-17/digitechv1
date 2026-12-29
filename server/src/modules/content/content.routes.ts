import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  DEFAULT_SITE_CONTENT,
  SiteContent,
} from '../../models/SiteContent';

export const updateSiteContentSchema = z.object({
  settings: z
    .object({
      currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'AED', 'CAD', 'AUD']),
      exchangeRate: z.coerce.number().positive().max(100000),
    })
    .partial()
    .optional(),
  hero: z
    .object({
      headline: z.string().trim().min(1).max(200),
      subheadline: z.string().trim().min(1).max(600),
      primaryCtaLabel: z.string().trim().min(1).max(60),
      primaryCtaTo: z.string().trim().min(1).max(200),
      secondaryCtaLabel: z.string().trim().min(1).max(60),
      secondaryCtaTo: z.string().trim().min(1).max(200),
    })
    .partial()
    .optional(),
  workflow: z
    .object({
      heading: z.string().trim().min(1).max(160),
      subheading: z.string().trim().min(1).max(400),
    })
    .partial()
    .optional(),
  about: z
    .object({
      title: z.string().trim().min(1).max(160),
      lead: z.string().trim().min(1).max(1000),
      card1Title: z.string().trim().min(1).max(120),
      card1Body: z.string().trim().min(1).max(600),
      card2Title: z.string().trim().min(1).max(120),
      card2Body: z.string().trim().min(1).max(600),
      card3Title: z.string().trim().min(1).max(120),
      card3Body: z.string().trim().min(1).max(600),
    })
    .partial()
    .optional(),
  footer: z
    .object({
      description: z.string().trim().min(1).max(600),
      copyrightText: z.string().trim().min(1).max(200),
      tagline: z.string().trim().min(1).max(200),
    })
    .partial()
    .optional(),
});

export type UpdateSiteContentBody = z.infer<typeof updateSiteContentSchema>;

export async function getOrCreateSiteContent() {
  let doc = await SiteContent.findOne({ key: 'default' }).lean();
  if (!doc) {
    const created = await SiteContent.create({
      key: 'default',
      ...DEFAULT_SITE_CONTENT,
    });
    doc = created.toObject();
  }

  return {
    content: {
      settings: { ...DEFAULT_SITE_CONTENT.settings, ...(doc.settings ?? {}) },
      hero: { ...DEFAULT_SITE_CONTENT.hero, ...(doc.hero ?? {}) },
      workflow: { ...DEFAULT_SITE_CONTENT.workflow, ...(doc.workflow ?? {}) },
      about: { ...DEFAULT_SITE_CONTENT.about, ...(doc.about ?? {}) },
      footer: { ...DEFAULT_SITE_CONTENT.footer, ...(doc.footer ?? {}) },
      updatedAt: doc.updatedAt ?? null,
    },
  };
}

export async function updateSiteContent(body: UpdateSiteContentBody) {
  const existing = await getOrCreateSiteContent();
  const nextSettings = {
    ...existing.content.settings,
    ...(body.settings ?? {}),
  };
  const nextHero = { ...existing.content.hero, ...(body.hero ?? {}) };
  const nextWorkflow = {
    ...existing.content.workflow,
    ...(body.workflow ?? {}),
  };
  const nextAbout = { ...existing.content.about, ...(body.about ?? {}) };
  const nextFooter = { ...existing.content.footer, ...(body.footer ?? {}) };

  const updated = await SiteContent.findOneAndUpdate(
    { key: 'default' },
    {
      $set: {
        settings: nextSettings,
        hero: nextHero,
        workflow: nextWorkflow,
        about: nextAbout,
        footer: nextFooter,
      },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  return {
    content: {
      settings: updated?.settings ?? nextSettings,
      hero: updated?.hero ?? nextHero,
      workflow: updated?.workflow ?? nextWorkflow,
      about: updated?.about ?? nextAbout,
      footer: updated?.footer ?? nextFooter,
      updatedAt: updated?.updatedAt ?? new Date(),
    },
  };
}

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await getOrCreateSiteContent();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

export const contentRouter = router;
