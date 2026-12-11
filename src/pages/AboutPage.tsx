import { ArrowRight, FolderTree, Headphones, Layers, ShieldCheck } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const FOLDER_STRUCTURE = `src/
├── app/                # App shell & route definitions
├── components/
│   ├── ui/             # Reusable Button, Badge, Skeletons, StudioImage
│   ├── layout/         # AnnouncementBar, Navbar, MegaMenu, Footer
│   ├── home/           # HeroShowcase, UpgradeFinder, CategoryShowcase...
│   ├── product/        # ProductCard, ProductGrid
│   └── cart/           # CartDrawer, CartItemRow
├── context/            # Global StoreContext (localStorage)
├── data/               # Navigation, hero slides, advisor options
├── hooks/              # useProducts, useDebounce
├── pages/              # Home, Products, Detail, Compare, Enquiry, About
├── services/           # Fake Store API service layer
├── styles/             # Tailwind v4 design tokens
├── types/              # TypeScript interfaces
└── utils/              # Formatters, filters, sorting helpers`;

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1360px] px-5 py-12 sm:px-8">
      <div className="rounded-2xl bg-[#0B1220] p-8 text-white sm:p-12">
        <Badge tone="cyan">Support & Architecture</Badge>
        <h1 className="mt-4 max-w-2xl font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Built with Crucial-inspired clarity and modular React folders.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
          This frontend pairs a clean, light-first enterprise hardware aesthetic
          with structured component architecture. All product data is loaded
          directly from the public Fake Store API.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink to="/products" variant="primary" size="md">
            <span>Explore Catalogue</span>
            <ArrowRight className="h-4 w-4" />
          </ButtonLink>
          <ButtonLink to="/enquiry" variant="outline-light" size="md">
            <span>Start Enquiry</span>
          </ButtonLink>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            icon: Layers,
            title: 'Modular UI System',
            copy: 'Primitive buttons, badges, headings, and skeletons are cleanly decoupled under components/ui/.',
          },
          {
            icon: ShieldCheck,
            title: 'Transparent Data Scope',
            copy: 'No backend, fake payments, or invented hardware specs. Only verified API fields are compared.',
          },
          {
            icon: Headphones,
            title: 'Procurement Ready',
            copy: 'Supports persistent cart, side-by-side compare matrix, wishlist, and quotation reference IDs.',
          },
        ].map(({ icon: Icon, title, copy }) => (
          <div
            key={title}
            className="rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-sm"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EBF5FC] text-[#0077C8]">
              <Icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-[#111827]">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">{copy}</p>
          </div>
        ))}
      </div>

      <section className="mt-12 rounded-2xl border border-[#DCE2EA] bg-[#F4F6F9] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <FolderTree className="h-5 w-5 text-[#0077C8]" />
          <h2 className="font-display text-xl font-bold text-[#111827]">
            Structured Project Folders
          </h2>
        </div>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-[#0B1220] p-5 font-mono text-xs leading-relaxed text-[#E2E8F0]">
          {FOLDER_STRUCTURE}
        </pre>
      </section>
    </div>
  );
}
