import mongoose, { Schema, type Model, type Types } from 'mongoose';

export interface SiteHeroContent {
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaTo: string;
  secondaryCtaLabel: string;
  secondaryCtaTo: string;
}

export interface SiteAboutContent {
  title: string;
  lead: string;
  card1Title: string;
  card1Body: string;
  card2Title: string;
  card2Body: string;
  card3Title: string;
  card3Body: string;
}

export interface SiteFooterContent {
  description: string;
  copyrightText: string;
  tagline: string;
}

export interface SiteWorkflowContent {
  heading: string;
  subheading: string;
}

export type SupportedCurrency = 'USD' | 'INR' | 'EUR' | 'GBP' | 'AED' | 'CAD' | 'AUD';

export interface SiteSettingsContent {
  currency: SupportedCurrency;
  exchangeRate: number;
}

export interface SiteContentDocument {
  _id: Types.ObjectId;
  key: string;
  settings: SiteSettingsContent;
  hero: SiteHeroContent;
  workflow: SiteWorkflowContent;
  about: SiteAboutContent;
  footer: SiteFooterContent;
  updatedAt: Date;
  createdAt: Date;
}

export const DEFAULT_SITE_CONTENT = {
  settings: {
    currency: 'USD' as SupportedCurrency,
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

const siteContentSchema = new Schema<SiteContentDocument>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
      index: true,
    },
    settings: {
      currency: {
        type: String,
        enum: ['USD', 'INR', 'EUR', 'GBP', 'AED', 'CAD', 'AUD'],
        default: 'USD',
      },
      exchangeRate: {
        type: Number,
        default: 1,
        min: 0.0001,
      },
    },
    hero: {
      headline: { type: String, required: true, trim: true },
      subheadline: { type: String, required: true, trim: true },
      primaryCtaLabel: { type: String, required: true, trim: true },
      primaryCtaTo: { type: String, required: true, trim: true },
      secondaryCtaLabel: { type: String, required: true, trim: true },
      secondaryCtaTo: { type: String, required: true, trim: true },
    },
    workflow: {
      heading: { type: String, required: true, trim: true },
      subheading: { type: String, required: true, trim: true },
    },
    about: {
      title: { type: String, required: true, trim: true },
      lead: { type: String, required: true, trim: true },
      card1Title: { type: String, required: true, trim: true },
      card1Body: { type: String, required: true, trim: true },
      card2Title: { type: String, required: true, trim: true },
      card2Body: { type: String, required: true, trim: true },
      card3Title: { type: String, required: true, trim: true },
      card3Body: { type: String, required: true, trim: true },
    },
    footer: {
      description: { type: String, required: true, trim: true },
      copyrightText: { type: String, required: true, trim: true },
      tagline: { type: String, required: true, trim: true },
    },
  },
  {
    collection: 'site_content',
    timestamps: true,
  }
);

export const SiteContent: Model<SiteContentDocument> =
  (mongoose.models.SiteContent as Model<SiteContentDocument>) ||
  mongoose.model<SiteContentDocument>('SiteContent', siteContentSchema);
