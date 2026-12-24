import { Types } from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Category } from '../models/Category';
import {
  ensureCounterMinimum,
  PRODUCT_LEGACY_ID_COUNTER,
} from '../models/Counter';
import { Product } from '../models/Product';

export interface SeedCategoryItem {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface SeedProductItem {
  legacyId: number;
  sku: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  categorySlug: string;
  imageUrl: string;
  rating: { rate: number; count: number };
  stockQty: number;
  isFeatured: boolean;
  specs: Record<string, string>;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SEED_CATEGORIES: SeedCategoryItem[] = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description:
      'Storage drives, displays, monitors, and commercial hardware.',
    sortOrder: 1,
  },
  {
    name: 'Jewelery',
    slug: 'jewelery',
    description: 'Precision-crafted accessories, rings, and fine pieces.',
    sortOrder: 2,
  },
  {
    name: "Men's Clothing",
    slug: 'mens-clothing',
    description: 'Durable workwear, jackets, and everyday technical apparel.',
    sortOrder: 3,
  },
  {
    name: "Women's Clothing",
    slug: 'womens-clothing',
    description: 'All-weather outerwear, activewear, and tailored essentials.',
    sortOrder: 4,
  },
];

const RAW_PRODUCTS: Array<{
  legacyId: number;
  title: string;
  price: number;
  description: string;
  categorySlug: string;
  imageUrl: string;
  rate: number;
  count: number;
  isFeatured?: boolean;
  specs: Record<string, string>;
}> = [
  {
    legacyId: 1,
    title: 'Fjallraven - Foldsack No. 1 Backpack, Fits 15 Laptops',
    price: 109.95,
    description:
      'Your perfect pack for everyday use and walks in the forest. Stash your laptop (up to 15 inches) in the padded sleeve, your everyday.',
    categorySlug: 'mens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/81fPKd-2AYL._AC_SL1500_t.png',
    rate: 3.9,
    count: 120,
    isFeatured: true,
    specs: { Capacity: '15-inch Laptop', Material: 'G-1000 HeavyDuty Eco' },
  },
  {
    legacyId: 2,
    title: 'Mens Casual Premium Slim Fit T-Shirts',
    price: 22.3,
    description:
      'Slim-fitting style, contrast raglan long sleeve, three-button henley placket, light weight & soft fabric for breathable and comfortable wearing.',
    categorySlug: 'mens-clothing',
    imageUrl:
      'https://fakestoreapi.com/img/71-3HjGNDUL._AC_SY879._SX._UX._SY._UY_t.png',
    rate: 4.1,
    count: 259,
    specs: { Fit: 'Slim Fit', Material: 'Cotton Blend' },
  },
  {
    legacyId: 3,
    title: 'Mens Cotton Jacket',
    price: 55.99,
    description:
      'Great outerwear jackets for Spring/Autumn/Winter, suitable for many occasions, such as working, hiking, camping, mountain/rock climbing, cycling, traveling or other outdoors.',
    categorySlug: 'mens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/71li-ujtlUL._AC_UX679_t.png',
    rate: 4.7,
    count: 500,
    isFeatured: true,
    specs: { Season: 'All-Season', Closure: 'Full Zip' },
  },
  {
    legacyId: 4,
    title: 'Mens Casual Slim Fit',
    price: 15.99,
    description:
      'The color could be slightly different between on the screen and in practice. Please note that body builds vary by person.',
    categorySlug: 'mens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/71YXzeOuslL._AC_UY879_t.png',
    rate: 2.1,
    count: 430,
    specs: { Fit: 'Slim', Care: 'Machine Washable' },
  },
  {
    legacyId: 5,
    title:
      "John Hardy Women's Legends Naga Gold & Silver Dragon Station Chain Bracelet",
    price: 695,
    description:
      "From our Legends Collection, the Naga was inspired by the mythical water dragon that protects the ocean's pearl.",
    categorySlug: 'jewelery',
    imageUrl:
      'https://fakestoreapi.com/img/71pWzhdJNwL._AC_UL640_QL65_ML3_t.png',
    rate: 4.6,
    count: 400,
    isFeatured: true,
    specs: { Metal: 'Sterling Silver & 18K Gold', Clasp: 'Lobster' },
  },
  {
    legacyId: 6,
    title: 'Solid Gold Petite Micropave',
    price: 168,
    description:
      'Satisfaction Guaranteed. Return or exchange any order within 30 days. Designed and sold by Hafeez Center in the United States.',
    categorySlug: 'jewelery',
    imageUrl:
      'https://fakestoreapi.com/img/61sbMiUnoGL._AC_UL640_QL65_ML3_t.png',
    rate: 3.9,
    count: 70,
    specs: { Metal: '14K Solid Gold', Setting: 'Micropave' },
  },
  {
    legacyId: 7,
    title: 'White Gold Plated Princess',
    price: 9.99,
    description:
      'Classic Created Wedding Engagement Solitaire Diamond Promise Ring for Her. Gifts to spoil your love more for Engagement, Wedding, Anniversary.',
    categorySlug: 'jewelery',
    imageUrl:
      'https://fakestoreapi.com/img/71YAIFU48IL._AC_UL640_QL65_ML3_t.png',
    rate: 3.0,
    count: 400,
    specs: { Plating: 'White Gold Plated', Cut: 'Princess' },
  },
  {
    legacyId: 8,
    title: 'Pierced Owl Rose Gold Plated Stainless Steel Double',
    price: 10.99,
    description:
      'Rose Gold Plated Double Flared Tunnel Plug Earrings. Made of 316L Stainless Steel.',
    categorySlug: 'jewelery',
    imageUrl:
      'https://fakestoreapi.com/img/51UDEzMJVpL._AC_UL640_QL65_ML3_t.png',
    rate: 1.9,
    count: 100,
    specs: { Material: '316L Stainless Steel', Finish: 'Rose Gold' },
  },
  {
    legacyId: 9,
    title: 'WD 2TB Elements Portable External Hard Drive - USB 3.0',
    price: 64,
    description:
      'USB 3.0 and USB 2.0 Compatibility. Fast data transfers. Improve PC Performance. High Capacity; Compatibility Formatted NTFS for Windows.',
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/61IBBVJvSDL._AC_SY879_t.png',
    rate: 3.3,
    count: 203,
    specs: { Capacity: '2 TB', Interface: 'USB 3.0 / USB 2.0' },
  },
  {
    legacyId: 10,
    title: 'SanDisk SSD PLUS 1TB Internal SSD - SATA III 6 Gb/s',
    price: 109,
    description:
      'Easy upgrade for faster boot up, shutdown, application load and response. Boosts burst write performance, making it ideal for typical PC workloads.',
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/61U7T1koQqL._AC_SX679_t.png',
    rate: 2.9,
    count: 470,
    specs: { Capacity: '1 TB', Interface: 'SATA III 6 Gb/s', ReadSpeed: '535 MB/s' },
  },
  {
    legacyId: 11,
    title:
      'Silicon Power 256GB SSD 3D NAND A55 SLC Cache Performance Boost SATA III 2.5',
    price: 109,
    description:
      '3D NAND flash are applied to deliver high transfer speeds. Remarkable transfer speeds that enable faster bootup and improved overall system performance.',
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/71kWymZ+c+L._AC_SX679_t.png',
    rate: 4.8,
    count: 319,
    isFeatured: true,
    specs: { Capacity: '256 GB', FormFactor: '2.5-inch SATA III' },
  },
  {
    legacyId: 12,
    title:
      'WD 4TB Gaming Drive Works with Playstation 4 Portable External Hard Drive',
    price: 114,
    description:
      "Expand your PS4 gaming experience, Play anywhere. Fast and easy, setup. Sleek design with high capacity, 3-year manufacturer's limited warranty.",
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/61mtL65D4cL._AC_SX679_t.png',
    rate: 4.8,
    count: 400,
    isFeatured: true,
    specs: { Capacity: '4 TB', Warranty: '3 Years' },
  },
  {
    legacyId: 13,
    title: 'Acer SB220Q bi 21.5 inches Full HD (1920 x 1080) IPS Ultra-Thin',
    price: 599,
    description:
      '21.5 inches Full HD (1920 x 1080) widescreen IPS display and Radeon free Sync technology. Zero-frame design | ultra-thin | 4ms response time | IPS panel.',
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/81QpkIctqPL._AC_SX679_t.png',
    rate: 2.9,
    count: 250,
    specs: { Resolution: '1920 x 1080', Panel: '21.5" IPS', RefreshRate: '75 Hz' },
  },
  {
    legacyId: 14,
    title:
      'Samsung 49-Inch CHG90 144Hz Curved Gaming Monitor (LC49HG90DMNXZA) – Super Ultrawide Screen QLED',
    price: 999.99,
    description:
      '49 inch super ultrawide 32:9 curved gaming monitor with dual 27 inch screen side by side. Quantum Dot (QLED) technology, HDR support and factory calibration.',
    categorySlug: 'electronics',
    imageUrl: 'https://fakestoreapi.com/img/81Zt42ioCgL._AC_SX679_t.png',
    rate: 2.2,
    count: 140,
    isFeatured: true,
    specs: { Size: '49-inch QLED', RefreshRate: '144 Hz', Aspect: '32:9' },
  },
  {
    legacyId: 15,
    title: "BIYLACLESEN Women's 3-in-1 Snowboard Jacket Winter Coats",
    price: 56.99,
    description:
      'Note: The Jackets is US standard size. Material: 100% Polyester; Detachable Liner Fabric: Warm Fleece. Detachable Functional Liner: Skin Friendly, Lightweigt and Warm.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/51Y5NI-I5jL._AC_UX679_t.png',
    rate: 2.6,
    count: 235,
    specs: { Shell: '100% Polyester', Liner: 'Detachable Fleece' },
  },
  {
    legacyId: 16,
    title:
      "Lock and Love Women's Removable Hooded Faux Leather Moto Biker Jacket",
    price: 29.95,
    description:
      '100% POLYURETHANE (shell) 100% POLYESTER (lining). Faux leather material for style and comfort. 2 pockets on front, 2-For-One hooded denim style faux leather jacket.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/81XH0e8fefL._AC_UY879_t.png',
    rate: 2.9,
    count: 340,
    specs: { Material: 'Faux Leather', Hood: 'Removable' },
  },
  {
    legacyId: 17,
    title: 'Rain Jacket Women Windbreaker Striped Climbing Raincoats',
    price: 39.99,
    description:
      'Lightweight perfet for trip or casual wear. Long sleeve with hooded, adjustable drawstring waist design. Button and zipper front closure raincoat.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/71HblAHs5xL._AC_UY879_-2t.png',
    rate: 3.8,
    count: 679,
    specs: { Weatherproof: 'Water-Resistant', Fit: 'Drawstring Waist' },
  },
  {
    legacyId: 18,
    title: "MBJ Women's Solid Short Sleeve Boat Neck V",
    price: 9.85,
    description:
      '95% RAYON 5% SPANDEX. Lightweight fabric with great stretch for comfort. Ribbed on sleeves and neckline, double stitching on bottom hem.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/71z3kpMAYsL._AC_UY879_t.png',
    rate: 4.7,
    count: 130,
    specs: { Material: '95% Rayon, 5% Spandex', Neckline: 'Boat Neck' },
  },
  {
    legacyId: 19,
    title: "Opna Women's Short Sleeve Moisture",
    price: 7.95,
    description:
      '100% Polyester, Machine wash, Lightweight, roomy and highly breathable with moisture wicking fabric which helps to keep moisture away.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/51eg55uWmdL._AC_UX679_t.png',
    rate: 4.5,
    count: 146,
    specs: { Material: '100% Moisture-Wicking Polyester', Care: 'Machine Wash' },
  },
  {
    legacyId: 20,
    title: 'DANVOUY Womens T Shirt Casual Cotton Short',
    price: 12.99,
    description:
      '95% Cotton, 5% Spandex. Features: Casual, Short Sleeve, Letter Print, V-Neck, Fashion Tees.',
    categorySlug: 'womens-clothing',
    imageUrl: 'https://fakestoreapi.com/img/61pHAEJ4NML._AC_UX679_t.png',
    rate: 3.6,
    count: 145,
    specs: { Material: '95% Cotton, 5% Spandex', Sleeve: 'Short Sleeve' },
  },
];

export const SEED_PRODUCTS: SeedProductItem[] = RAW_PRODUCTS.map((item) => ({
  legacyId: item.legacyId,
  sku: `DT-${String(item.legacyId).padStart(4, '0')}`,
  title: item.title,
  slug: `${slugify(item.title)}-${item.legacyId}`,
  description: item.description,
  price: item.price,
  categorySlug: item.categorySlug,
  imageUrl: item.imageUrl,
  rating: { rate: item.rate, count: item.count },
  stockQty: 25,
  isFeatured: Boolean(item.isFeatured),
  specs: item.specs,
}));

export interface SeedCatalogResult {
  categoriesSeeded: number;
  productsSeeded: number;
}

export async function seedCatalog(): Promise<SeedCatalogResult> {
  const categoryMap = new Map<string, Types.ObjectId>();

  for (const cat of SEED_CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      {
        $set: {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          sortOrder: cat.sortOrder,
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, doc._id);
  }

  for (const item of SEED_PRODUCTS) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug "${item.categorySlug}"`);
    }

    await Product.findOneAndUpdate(
      { legacyId: item.legacyId },
      {
        $set: {
          legacyId: item.legacyId,
          sku: item.sku,
          title: item.title,
          slug: item.slug,
          description: item.description,
          price: item.price,
          category: categoryId,
          images: [
            {
              url: item.imageUrl,
              publicId: '',
              alt: item.title,
              isPrimary: true,
            },
          ],
          rating: item.rating,
          stockQty: item.stockQty,
          isFeatured: item.isFeatured,
          isActive: true,
          specs: item.specs,
        },
      },
      { upsert: true, new: true }
    );
  }

  await ensureCounterMinimum(PRODUCT_LEGACY_ID_COUNTER, SEED_PRODUCTS.length);

  return {
    categoriesSeeded: SEED_CATEGORIES.length,
    productsSeeded: SEED_PRODUCTS.length,
  };
}

async function runCli(): Promise<void> {
  try {
    await connectDatabase();
    const result = await seedCatalog();
    console.log(
      `Seeded ${result.categoriesSeeded} categories and ${result.productsSeeded} products.`
    );
    await disconnectDatabase();
    process.exit(0);
  } catch (err) {
    console.error('Catalog seed failed:', err);
    await disconnectDatabase().catch(() => undefined);
    process.exit(1);
  }
}

if (require.main === module) {
  void runCli();
}
