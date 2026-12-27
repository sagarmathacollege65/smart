import type { ReactNode } from 'react';
import { LogOut, MapPin, Menu, Moon, Sun } from 'lucide-react';
import type { SavedUserLocation } from '../data/nepalLocations.ts';
import { maskNepalPhone } from '../utils/phoneAuth.ts';
import type { AuthSession } from './LoginPage.tsx';

interface HeaderProps {
  darkMode: boolean;
  session: AuthSession;
  location?: SavedUserLocation;
  notificationSlot?: ReactNode;
  onToggleDarkMode: () => void;
  onSignOut: () => void;
  onOpenMobileMenu: () => void;
  onGoDashboard: () => void;
  onOpenChangeLocation?: () => void;
}

export function Header({
  darkMode,
  session,
  location,
  notificationSlot,
  onToggleDarkMode,
  onSignOut,
  onOpenMobileMenu,
  onGoDashboard,
  onOpenChangeLocation,
}: HeaderProps) {
  const shortMuni = location
    ? location.municipality
        .replace(' Sub-Metropolitan City', '')
        .replace(' Metropolitan City', '')
        .replace(' Rural Municipality', ' RM')
        .replace(' Municipality', '')
    : '';

  return (
    <header className="sticky top-0 z-40 bg-[#F8FAFC]/95 dark:bg-[#0B1120]/95 backdrop-blur border-b border-[#CBD5E1] dark:border-[#1E293B]">
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden h-10 w-10 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-center cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGoDashboard}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <img
              src="/assets/aistudio/smart-palika-primary_485c9b07.png"
              alt="SmartPalika logo"
              className="w-9 h-9 rounded-full object-contain bg-white p-0.5 shrink-0"
            />
            <span className="font-bold text-lg tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Smart<span className="text-[#1E40AF] dark:text-[#60A5FA]">Palika</span>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {location && onOpenChangeLocation && (
            <button
              type="button"
              onClick={onOpenChangeLocation}
              title={`Change location (${location.municipality}, ${location.wardNumber})`}
              className="hidden md:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#1E40AF] dark:hover:border-[#60A5FA] text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] whitespace-nowrap cursor-pointer transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" aria-hidden="true" />
              <span className="max-w-[140px] truncate">{shortMuni}</span>
              <span className="text-[#64748B] dark:text-[#94A3B8]">· {location.wardNumber}</span>
            </button>
          )}

          <span
            title={`${session.carrier} (${maskNepalPhone(session.phone)})`}
            className="hidden xl:inline-flex items-center h-10 px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] text-xs font-mono font-semibold text-[#1E40AF] dark:text-[#93C5FD] whitespace-nowrap"
          >
            {session.name ? `${session.name} · ` : ''}
            {maskNepalPhone(session.phone)}
          </span>

          {notificationSlot}

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer transition-colors"
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span className="hidden md:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                <span className="hidden md:inline">Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
