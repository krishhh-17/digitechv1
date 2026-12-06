import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, ShieldCheck } from 'lucide-react';
import { FOOTER_COLUMNS } from '../../data/navigation';
import { useStore } from '../../context/StoreContext';

export function Footer() {
  const [email, setEmail] = useState('');
  const { pushToast } = useStore();

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      pushToast('Please enter a valid email address.', 'error');
      return;
    }
    pushToast('Subscribed to demo product & deal alerts.', 'accent');
    setEmail('');
  };

  return (
    <footer className="mt-20 bg-[#0B1220] text-white">
      {/* Top Newsletter Strip */}
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-6 px-5 py-10 sm:px-8 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              Get the latest hardware updates & B2B offers
            </h2>
            <p className="mt-1 text-sm text-white/70">
              Sign up for demo alerts on top-rated items, guides, and procurement tips.
            </p>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-md items-center gap-2"
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for updates"
              className="h-11 flex-1 rounded-md border border-white/20 bg-white/10 px-4 text-sm text-white placeholder:text-white/50 focus:border-[#00A3E0] focus:bg-white/15 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md bg-[#0077C8] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#00A3E0] cursor-pointer"
            >
              <span>Subscribe</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      {/* Sitemap Columns */}
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#0077C8] text-xs font-black text-white">
              D
            </span>
            <span>
              digitech<span className="text-[#00A3E0]">.</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            A Crucial-inspired, modular frontend storefront built with structured
            React components. Product data is sourced from the public Fake Store
            API for demonstration purposes.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80">
            <ShieldCheck className="h-4 w-4 text-[#00A3E0]" aria-hidden="true" />
            <span>Client-side localStorage persistence</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-8">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white/50">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {'external' in link && link.external ? (
                      <a
                        href={link.to}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-white/75 transition-colors hover:text-[#00A3E0]"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={link.to}
                        className="text-sm text-white/75 transition-colors hover:text-[#00A3E0]"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-5 py-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            © {new Date().getFullYear()} DigiTech Storefront · Crucial-Inspired UI Architecture
          </p>
          <p>
            Demo scope: No real payments, live inventory, or Micron/Crucial affiliation.
          </p>
        </div>
      </div>
    </footer>
  );
}
