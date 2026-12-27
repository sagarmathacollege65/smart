import type { NavSection } from '../types/modules.ts';

interface FooterProps {
  onSelectSection: (section: NavSection) => void;
}

export function Footer({ onSelectSection }: FooterProps) {
  return (
    <footer className="bg-white dark:bg-[#0F172A] border-t border-[#CBD5E1] dark:border-[#1E293B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/assets/aistudio/smart-palika-primary_485c9b07.png"
            alt="SmartPalika logo"
            className="w-8 h-8 rounded-full object-contain bg-white p-0.5 shrink-0"
          />
          <div>
            <p className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
              SmartPalika — Smart Cities &amp; Digital Governance
            </p>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Interactive concept portal showcasing citizen feedback and municipal modules.
            </p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-4 text-sm font-medium text-[#334155] dark:text-[#CBD5E1]"
        >
          <button
            type="button"
            onClick={() => onSelectSection('dashboard')}
            className="hover:text-[#1E40AF] dark:hover:text-[#93C5FD] cursor-pointer"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('environment')}
            className="hover:text-[#1E40AF] dark:hover:text-[#93C5FD] cursor-pointer"
          >
            Environment
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('services')}
            className="hover:text-[#1E40AF] dark:hover:text-[#93C5FD] cursor-pointer"
          >
            Citizen Services
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('announcements')}
            className="hover:text-[#1E40AF] dark:hover:text-[#93C5FD] cursor-pointer"
          >
            Announcements
          </button>
        </nav>
      </div>
    </footer>
  );
}
