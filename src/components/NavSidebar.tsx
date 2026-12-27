import {
  Bell,
  Car,
  FileCheck2,
  LayoutDashboard,
  Map as MapIcon,
  Recycle,
  Wind,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../data/moduleData.ts';
import type { NavSection } from '../types/modules.ts';

interface NavSidebarProps {
  activeSection: NavSection;
  mobileOpen: boolean;
  onSelectSection: (section: NavSection) => void;
  onCloseMobile: () => void;
}

function getNavIcon(id: NavSection) {
  switch (id) {
    case 'dashboard':
      return LayoutDashboard;
    case 'environment':
      return Wind;
    case 'waste':
      return Recycle;
    case 'mobility':
      return Car;
    case 'infrastructure':
      return MapIcon;
    case 'services':
      return FileCheck2;
    case 'announcements':
      return Bell;
  }
}

export function NavSidebar({
  activeSection,
  mobileOpen,
  onSelectSection,
  onCloseMobile,
}: NavSidebarProps) {
  function handlePick(section: NavSection) {
    onSelectSection(section);
    onCloseMobile();
  }

  const navContent = (
    <nav aria-label="Main sections" className="p-3 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = getNavIcon(item.id);
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handlePick(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`w-full text-left rounded-xl px-3 py-2.5 flex items-start gap-3 transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#1E40AF] text-white'
                : 'text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF6FF] dark:hover:bg-[#1E293B]'
            }`}
          >
            <Icon
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                isActive ? 'text-white' : 'text-[#1E40AF] dark:text-[#60A5FA]'
              }`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex flex-col">
              <span className="text-sm font-bold leading-snug">{item.label}</span>
              {item.subtitle && (
                <span
                  className={`text-xs leading-snug mt-0.5 ${
                    isActive
                      ? 'text-[#DBEAFE]'
                      : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {item.subtitle}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Persistent desktop sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 border-r border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
        <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-3">
          {navContent}
        </div>
      </aside>

      {/* Mobile slide-over navigation drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-80 max-w-[88vw] h-full bg-white dark:bg-[#0F172A] border-r border-[#CBD5E1] dark:border-[#1E293B] flex flex-col">
            <div className="h-16 px-4 border-b border-[#CBD5E1] dark:border-[#1E293B] flex items-center justify-between">
              <span className="font-bold text-base text-[#0F172A] dark:text-[#F8FAFC]">
                Navigation
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-lg border border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">{navContent}</div>
          </aside>
        </div>
      )}
    </>
  );
}
