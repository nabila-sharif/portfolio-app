import { ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { InfoModalType } from './InfoModal';

interface SiteFooterProps {
  onOpenModal: (modal: InfoModalType) => void;
}

const FOOTER_LINKS: { id: InfoModalType; label: string }[] = [
  { id: 'about', label: 'About Us' },
  { id: 'services', label: 'Custom Services' },
  { id: 'how-to-use', label: 'How to Use' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'contact', label: 'Contact' },
];

export function SiteFooter({ onOpenModal }: SiteFooterProps) {
  return (
    <footer className="no-print shrink-0 border-t border-zinc-200 bg-white px-4 py-3.5 text-[12.5px] text-zinc-500 sm:px-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Personal Branding, Copyright & Privacy Assurance */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-zinc-800">
            {SITE_CONFIG.fullBrand}
          </span>
          <span aria-hidden="true" className="hidden text-zinc-300 sm:inline">
            ·
          </span>
          <span className="text-zinc-600">{SITE_CONFIG.copyright}</span>
          <span aria-hidden="true" className="hidden text-zinc-300 sm:inline">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>Auto-saved locally — never leaves your browser</span>
          </span>
        </div>

        {/* Right: Legal/Service Links & Hire Me Button */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {FOOTER_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenModal(item.id)}
                className="text-[12.5px] text-zinc-600 transition-colors hover:text-zinc-900 hover:underline underline-offset-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 rounded"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => onOpenModal('services')}
            className="inline-flex items-center rounded-md border border-zinc-300 bg-zinc-50 px-2.5 py-1 text-[12px] font-medium text-zinc-900 transition-colors hover:border-zinc-500 hover:bg-zinc-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
          >
            Hire Me for Custom Portfolio
          </button>
        </div>
      </div>
    </footer>
  );
}
