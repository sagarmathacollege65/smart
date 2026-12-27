import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnnouncementDetailModal } from './components/AnnouncementDetailModal.tsx';
import { AnnouncementsView } from './components/AnnouncementsView.tsx';
import { EmergencySosModal } from './components/citizen-services/EmergencySosModal.tsx';
import { CitizenFeedbackDesk } from './components/CitizenFeedbackDesk.tsx';
import { CitizenServicesView } from './components/CitizenServicesView.tsx';
import { DashboardCivicWidgets } from './components/DashboardCivicWidgets.tsx';
import { EmergencyAlertBanner } from './components/EmergencyAlertBanner.tsx';
import { EnvironmentView, type PollutionReportDraft } from './components/EnvironmentView.tsx';
import { Footer } from './components/Footer.tsx';
import { GovernanceProjects } from './components/GovernanceProjects.tsx';
import { Header } from './components/Header.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { InfrastructureView, type RoadReportDraft } from './components/InfrastructureView.tsx';
import { LoginPage, type AuthSession } from './components/LoginPage.tsx';
import { NavSidebar } from './components/NavSidebar.tsx';
import { NotificationBell } from './components/NotificationBell.tsx';
import { PillarsShowcase } from './components/PillarsShowcase.tsx';
import { ProfileLocationModal } from './components/ProfileLocationModal.tsx';
import { SmartMobilityView } from './components/SmartMobilityView.tsx';
import { WasteRecyclingView } from './components/WasteRecyclingView.tsx';
import { DEMO_PREVIEW_APPLICATIONS } from './data/citizenServicesCatalog.ts';
import { DEFAULT_USER_LOCATION, type SavedUserLocation } from './data/nepalLocations.ts';
import { GOVERNANCE_PROJECTS, INITIAL_FEEDBACK } from './data/seedData.ts';
import { useAnnouncements } from './hooks/useAnnouncements.ts';
import type { AnnouncementRecord } from './types/announcements.ts';
import type {
  CitizenApplicationRecord,
  CitizenNotificationRecord,
  CitizenServicePrefill,
  ServiceCategoryId,
} from './types/citizenServices.ts';
import type { CitizenFeedback, CityId, FeedbackCategory } from './types/civic.ts';
import type { NavSection } from './types/modules.ts';
import { addReportPoints } from './utils/civicPoints.ts';
import { summarizeFeedback } from './utils/feedbackLogic.ts';

const THEME_KEY = 'innovate-nepal-theme';
const SESSION_KEY = 'innovate-nepal-session';
const FEEDBACK_KEY = 'innovate-nepal-feedback';
const POINTS_KEY = 'innovate-nepal-civic-points';
const LOCATION_KEY = 'smartpalika-user-location';
const LOCAL_APPS_KEY = 'innovate-nepal-cs-local-apps-v1';
const LOCAL_NOTIFS_KEY = 'innovate-nepal-cs-local-notifs-v1';

function readSavedLocation(): SavedUserLocation {
  try {
    const raw = window.localStorage.getItem(LOCATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedUserLocation>;
      if (parsed && parsed.province && parsed.district && parsed.municipality && parsed.wardNumber) {
        return {
          province: parsed.province,
          district: parsed.district,
          municipality: parsed.municipality,
          wardNumber: parsed.wardNumber,
        };
      }
    }
  } catch {
    // Fallback
  }
  return DEFAULT_USER_LOCATION;
}

function readLocalAppsSnapshot(): CitizenApplicationRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_APPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as CitizenApplicationRecord[];
      }
    }
  } catch {
    // Ignore
  }
  return DEMO_PREVIEW_APPLICATIONS;
}

function readLocalNotifsSnapshot(): CitizenNotificationRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_NOTIFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as CitizenNotificationRecord[];
    }
  } catch {
    // Ignore
  }
  return [];
}

function readDarkMode(): boolean {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark';
  } catch {
    return false;
  }
}

function readSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed && typeof parsed.phone === 'string' && typeof parsed.carrier === 'string') {
      return {
        phone: parsed.phone,
        carrier: parsed.carrier,
        name: typeof parsed.name === 'string' ? parsed.name : '',
        signedInAt: typeof parsed.signedInAt === 'string' ? parsed.signedInAt : '',
      };
    }
  } catch {
    // Ignore invalid storage entries
  }
  return null;
}

function readFeedback(): CitizenFeedback[] {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_KEY);
    if (!raw) return INITIAL_FEEDBACK;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as CitizenFeedback[];
    }
  } catch {
    // Fallback to seed feedback
  }
  return INITIAL_FEEDBACK;
}

function readPoints(): number {
  try {
    const raw = window.localStorage.getItem(POINTS_KEY);
    if (!raw) return 20;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 20;
  } catch {
    return 20;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(readDarkMode);
  const [session, setSession] = useState<AuthSession | null>(readSession);
  const [savedLocation, setSavedLocation] = useState<SavedUserLocation>(readSavedLocation);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [feedback, setFeedback] = useState<CitizenFeedback[]>(readFeedback);
  const [civicPoints, setCivicPoints] = useState<number>(readPoints);
  const [verifiedServicePoints, setVerifiedServicePoints] = useState<number>(0);
  const [servicePrefill, setServicePrefill] = useState<CitizenServicePrefill | null>(null);
  const [csInitialCategory, setCsInitialCategory] = useState<ServiceCategoryId | null>(null);
  const [openAnnouncement, setOpenAnnouncement] = useState<AnnouncementRecord | null>(null);
  const [sosOpen, setSosOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [csApps, setCsApps] = useState<CitizenApplicationRecord[]>(readLocalAppsSnapshot);
  const [csNotifs, setCsNotifs] = useState<CitizenNotificationRecord[]>(readLocalNotifsSnapshot);

  const ann = useAnnouncements();

  const applySavedLocation = useCallback(
    (nextLoc: SavedUserLocation) => {
      setSavedLocation(nextLoc);
      try {
        window.localStorage.setItem(LOCATION_KEY, JSON.stringify(nextLoc));
      } catch {
        // Ignore storage errors
      }
      ann.updatePreferences({
        location: nextLoc,
        subscribedCategories: ann.userState.subscribedCategories,
        preferredLanguage: ann.userState.preferredLanguage,
      });
    },
    [ann],
  );

  const handleCsDataSync = useCallback(
    (payload: { apps: CitizenApplicationRecord[]; notifs: CitizenNotificationRecord[] }) => {
      setCsApps(payload.apps);
      setCsNotifs(payload.notifs);
    },
    [],
  );

  const handleMarkAppNotifRead = useCallback((id: string) => {
    setCsNotifs((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, isRead: true } : n));
      try {
        window.localStorage.setItem(LOCAL_NOTIFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      if (session) {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedback));
    } catch {
      // Ignore storage errors
    }
  }, [feedback]);

  useEffect(() => {
    try {
      window.localStorage.setItem(POINTS_KEY, String(civicPoints));
    } catch {
      // Ignore storage errors
    }
  }, [civicPoints]);

  const summary = useMemo(() => summarizeFeedback(feedback), [feedback]);
  const totalCivicPoints = civicPoints + verifiedServicePoints;

  const relatedAnnouncements = useMemo(() => {
    if (!openAnnouncement) return [];
    return ann.activePublicAnnouncements
      .filter((a) => a.id !== openAnnouncement.id && a.category === openAnnouncement.category)
      .slice(0, 3);
  }, [ann.activePublicAnnouncements, openAnnouncement]);

  function handleSelectSection(section: NavSection) {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAddFeedback(entry: {
    cityId: CityId;
    category: FeedbackCategory;
    title: string;
    details: string;
    reporterName: string;
  }) {
    const newItem: CitizenFeedback = {
      id: `fb-${Date.now()}`,
      cityId: entry.cityId,
      category: entry.category,
      title: entry.title,
      details: entry.details,
      reporterName: entry.reporterName,
      status: 'pending',
      votes: 1,
      createdAt: new Date().toISOString(),
    };
    setFeedback((prev) => [newItem, ...prev]);
    setCivicPoints((prev) => addReportPoints(prev));
  }

  function handleToggleResolve(id: string) {
    setFeedback((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === 'resolved' ? 'pending' : 'resolved' }
          : item,
      ),
    );
  }

  function handleUpvote(id: string) {
    setFeedback((prev) =>
      prev.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item)),
    );
  }

  function handleReportPollution(draft: PollutionReportDraft) {
    setServicePrefill({
      categoryId: 'grievances',
      serviceId: 'public_infra_complaint',
      municipality: savedLocation.municipality,
      wardNumber: savedLocation.wardNumber,
      locationDetails: draft.locationLabel,
      notes: `Air pollution report (${draft.bandLabel}): AQI ${draft.aqi}, PM2.5 ${draft.pm25} µg/m³, PM10 ${draft.pm10} µg/m³.`,
      bannerText: `Pre-filled from Environment AQI Map: ${draft.locationLabel} (AQI ${draft.aqi} · ${draft.bandLabel})`,
    });
    setCsInitialCategory('grievances');
    setActiveSection('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleReportRoadIssue(draft: RoadReportDraft) {
    setServicePrefill({
      categoryId: 'grievances',
      serviceId: draft.kind === 'toilet' ? 'public_infra_complaint' : 'road_damage',
      municipality: savedLocation.municipality,
      wardNumber: savedLocation.wardNumber,
      locationDetails: draft.locationLabel,
      notes: draft.note,
      bannerText: `Pre-filled from Infrastructure Map: ${draft.roadName} (${draft.conditionLabel}). Please attach a photo to earn Citizen Points.`,
    });
    setCsInitialCategory('grievances');
    setActiveSection('services');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenAnnouncement(item: AnnouncementRecord) {
    setOpenAnnouncement(item);
    ann.recordView(item);
  }

  function handleAnnouncementAction(item: AnnouncementRecord) {
    ann.recordRelatedApplication(item.id);
    setOpenAnnouncement(null);
    if (item.actionKind === 'service' && item.actionCategoryId && item.actionServiceId) {
      setServicePrefill({
        categoryId: item.actionCategoryId,
        serviceId: item.actionServiceId,
        municipality: item.municipality || ann.location.municipality,
        wardNumber: item.wardNumber || ann.location.wardNumber,
        locationDetails: item.issuingOffice || item.municipality,
        notes: `Opened from announcement: ${item.titleEn}`,
        bannerText: `Linked from announcement: ${item.titleEn}`,
      });
      handleSelectSection('services');
      return;
    }
    if (item.actionKind === 'infrastructure') {
      handleSelectSection('infrastructure');
    } else if (item.actionKind === 'environment') {
      handleSelectSection('environment');
    } else if (item.actionKind === 'mobility') {
      handleSelectSection('mobility');
    } else if (item.actionKind === 'waste') {
      handleSelectSection('waste');
    }
  }

  if (!session) {
    return (
      <>
        <LoginPage
          darkMode={darkMode}
          initialLocation={savedLocation}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onOpenSos={() => setSosOpen(true)}
          onVerified={(next) => {
            setSession(next);
            if (next.location) {
              applySavedLocation(next.location);
            }
            setActiveSection('dashboard');
          }}
        />
        <EmergencySosModal
          open={sosOpen}
          savedLocation={savedLocation}
          initialLang={ann.userState.preferredLanguage}
          onClose={() => setSosOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]">
      <EmergencyAlertBanner
        banners={ann.emergencyBanners}
        language={ann.userState.preferredLanguage}
        onOpenAnnouncement={handleOpenAnnouncement}
        onDismiss={ann.dismissBanner}
      />

      <Header
        darkMode={darkMode}
        session={session}
        location={savedLocation}
        onOpenChangeLocation={() => setLocationModalOpen(true)}
        notificationSlot={
          <NotificationBell
            items={ann.activePublicAnnouncements}
            readIds={ann.userState.readIds}
            unreadCount={ann.unreadCount}
            pulseKey={ann.bellPulseKey}
            language={ann.userState.preferredLanguage}
            appNotifications={csNotifs}
            onMarkAsRead={ann.markAsRead}
            onMarkAllAsRead={ann.markAllAsRead}
            onOpenAnnouncement={handleOpenAnnouncement}
            onMarkAppNotifRead={handleMarkAppNotifRead}
            onOpenCitizenServices={() => {
              setCsInitialCategory(null);
              handleSelectSection('services');
            }}
            onViewAll={() => handleSelectSection('announcements')}
          />
        }
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onSignOut={() => setSession(null)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onGoDashboard={() => handleSelectSection('dashboard')}
      />

      <div className="flex-1 flex min-w-0">
        <NavSidebar
          activeSection={activeSection}
          mobileOpen={mobileMenuOpen}
          onSelectSection={handleSelectSection}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 min-w-0">
          {activeSection === 'dashboard' && (
            <>
              <HeroSection
                summary={summary}
                projectCount={GOVERNANCE_PROJECTS.length}
                civicPoints={totalCivicPoints}
              />
              <DashboardCivicWidgets
                location={savedLocation}
                applications={csApps}
                notifications={csNotifs}
                onOpenSos={() => setSosOpen(true)}
                onOpenChangeLocation={() => setLocationModalOpen(true)}
                onOpenServices={(catId) => {
                  setCsInitialCategory(catId ?? null);
                  setServicePrefill(null);
                  handleSelectSection('services');
                }}
              />
              <PillarsShowcase />
              <GovernanceProjects />
              <CitizenFeedbackDesk
                feedback={feedback}
                defaultReporterName={session.name}
                onAddFeedback={handleAddFeedback}
                onToggleResolve={handleToggleResolve}
                onUpvote={handleUpvote}
              />
            </>
          )}

          {activeSection === 'environment' && (
            <EnvironmentView
              darkMode={darkMode}
              onReportToGovernment={handleReportPollution}
            />
          )}

          {activeSection === 'waste' && (
            <WasteRecyclingView
              darkMode={darkMode}
              userPhone={session.phone}
            />
          )}

          {activeSection === 'mobility' && (
            <SmartMobilityView darkMode={darkMode} />
          )}

          {activeSection === 'infrastructure' && (
            <InfrastructureView
              darkMode={darkMode}
              onReportRoadIssue={handleReportRoadIssue}
            />
          )}

          {activeSection === 'services' && (
            <CitizenServicesView
              key={
                servicePrefill
                  ? `${servicePrefill.serviceId}-${servicePrefill.locationDetails}`
                  : `cs-${csInitialCategory ?? 'all'}`
              }
              defaultName={session.name}
              defaultLocation={savedLocation}
              initialPrefill={servicePrefill}
              initialCategoryId={csInitialCategory}
              onClearPrefill={() => setServicePrefill(null)}
              onVerifiedPointsChange={(pts) => setVerifiedServicePoints(pts)}
              onOpenSos={() => setSosOpen(true)}
              onDataSync={handleCsDataSync}
            />
          )}

          {activeSection === 'announcements' && (
            <AnnouncementsView
              announcements={ann.announcements}
              activePublicAnnouncements={ann.activePublicAnnouncements}
              auditLogs={ann.auditLogs}
              readIds={ann.userState.readIds}
              savedIds={ann.userState.savedIds}
              unreadCount={ann.unreadCount}
              location={ann.location}
              subscribedCategories={ann.userState.subscribedCategories}
              language={ann.userState.preferredLanguage}
              role={ann.roleInfo.role}
              isCloudSignedIn={Boolean(ann.fbUser)}
              isAdmin={ann.roleInfo.isAdmin}
              usingCloudAnnouncements={ann.usingCloudAnnouncements}
              onChangeLanguage={ann.setLanguage}
              onOpenAnnouncement={handleOpenAnnouncement}
              onMarkAllAsRead={ann.markAllAsRead}
              onToggleSave={ann.toggleSave}
              onUpdatePreferences={ann.updatePreferences}
              onSaveDraftOrUpdate={ann.createOrUpdateAnnouncement}
              onTransitionStatus={ann.transitionStatus}
              onTogglePin={ann.togglePin}
              onDelete={ann.removeAnnouncement}
              onSeedDemoToFirestore={ann.seedDemoToFirestore}
            />
          )}
        </main>
      </div>

      <Footer onSelectSection={handleSelectSection} />

      <AnnouncementDetailModal
        item={openAnnouncement}
        relatedItems={relatedAnnouncements}
        isSaved={openAnnouncement ? ann.userState.savedIds.includes(openAnnouncement.id) : false}
        language={ann.userState.preferredLanguage}
        onChangeLanguage={ann.setLanguage}
        onClose={() => setOpenAnnouncement(null)}
        onToggleSave={ann.toggleSave}
        onSelectRelated={handleOpenAnnouncement}
        onTriggerAction={handleAnnouncementAction}
      />

      <EmergencySosModal
        open={sosOpen}
        savedLocation={savedLocation}
        initialLang={ann.userState.preferredLanguage}
        onClose={() => setSosOpen(false)}
      />

      <ProfileLocationModal
        open={locationModalOpen}
        currentLocation={savedLocation}
        onSave={(nextLoc) => {
          applySavedLocation(nextLoc);
          setSession((prev) => (prev ? { ...prev, location: nextLoc } : prev));
        }}
        onClose={() => setLocationModalOpen(false)}
      />
    </div>
  );
}
