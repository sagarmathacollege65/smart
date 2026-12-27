import {
  Building2,
  CalendarHeart,
  CalendarOff,
  CloudLightning,
  Construction,
  GraduationCap,
  HeartPulse,
  Sprout,
  Wallet,
} from 'lucide-react';
import type { AnnouncementCategory } from '../types/announcements.ts';

interface AnnouncementCategoryIconProps {
  category: AnnouncementCategory;
  className?: string;
}

export function AnnouncementCategoryIcon({
  category,
  className = 'w-4 h-4',
}: AnnouncementCategoryIconProps) {
  switch (category) {
    case 'benefits':
      return <Wallet className={className} aria-hidden="true" />;
    case 'holidays':
      return <CalendarOff className={className} aria-hidden="true" />;
    case 'weather':
      return <CloudLightning className={className} aria-hidden="true" />;
    case 'agriculture':
      return <Sprout className={className} aria-hidden="true" />;
    case 'infrastructure':
      return <Construction className={className} aria-hidden="true" />;
    case 'education':
      return <GraduationCap className={className} aria-hidden="true" />;
    case 'health':
      return <HeartPulse className={className} aria-hidden="true" />;
    case 'municipal':
      return <Building2 className={className} aria-hidden="true" />;
    case 'events':
      return <CalendarHeart className={className} aria-hidden="true" />;
  }
}
