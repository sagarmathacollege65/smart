import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Info,
  MapPin,
  Moon,
  RefreshCw,
  ShieldCheck,
  Siren,
  Smartphone,
  Sun,
  UserPlus,
} from 'lucide-react';
import {
  DEFAULT_USER_LOCATION,
  getDistrictsForProvince,
  getMunicipalitiesForDistrict,
  getWardsForMunicipality,
  NEPAL_LOCATIONS,
  type SavedUserLocation,
} from '../data/nepalLocations.ts';
import { HERO_IMAGE } from '../data/seedData.ts';
import {
  detectNepalCarrier,
  formatNepalPhone,
  generateDemoOtp,
  isValidOtpFormat,
  maskNepalPhone,
  normalizeNepalPhone,
  validateNepalMobile,
  type NepalCarrier,
} from '../utils/phoneAuth.ts';
import { SafeImage } from './SafeImage.tsx';

export interface AuthSession {
  phone: string;
  carrier: NepalCarrier;
  name: string;
  signedInAt: string;
  email?: string;
  location?: SavedUserLocation;
  authMode?: 'sim_otp' | 'account';
}

interface DemoAccountRecord {
  id: string;
  name: string;
  identifier: string;
  phone: string;
  email: string;
  pwDigest: string;
  location: SavedUserLocation;
  createdAt: string;
}

const DEMO_ACCOUNTS_KEY = 'smartpalika-demo-accounts-v1';

function simpleLocalDigest(input: string): string {
  // Lightweight non-reversible local demo tag (never used for real security or Firestore)
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `demo_${(h >>> 0).toString(16)}`;
}

function readDemoAccounts(): DemoAccountRecord[] {
  try {
    const raw = window.localStorage.getItem(DEMO_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as DemoAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveDemoAccount(account: DemoAccountRecord) {
  try {
    const existing = readDemoAccounts().filter(
      (a) => a.identifier.toLowerCase() !== account.identifier.toLowerCase(),
    );
    window.localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify([account, ...existing]));
  } catch {
    // Ignore storage errors
  }
}

interface LoginPageProps {
  darkMode: boolean;
  initialLocation?: SavedUserLocation;
  onToggleDarkMode: () => void;
  onVerified: (session: AuthSession) => void;
  onOpenSos?: () => void;
}

const RESEND_SECONDS = 30;

function getCarrierBadgeClass(carrier: NepalCarrier): string {
  if (carrier === 'Nepal Telecom (NTC)') {
    return 'bg-[#1E40AF] text-white';
  }
  if (carrier === 'Ncell') {
    return 'bg-[#0F766E] text-white';
  }
  return 'bg-[#F59E0B] text-[#0F172A]';
}

export function LoginPage({
  darkMode,
  initialLocation,
  onToggleDarkMode,
  onVerified,
  onOpenSos,
}: LoginPageProps) {
  const [authTab, setAuthTab] = useState<'signin' | 'register'>('signin');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneRaw, setPhoneRaw] = useState('');
  const [fullName, setFullName] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Registration state (demo local only)
  const [regName, setRegName] = useState('');
  const [regIdentifier, setRegIdentifier] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState<string | null>(null);

  // Shared dependent Nepal location state (used by both Register & Sign In confirmation)
  const baseLoc = initialLocation ?? DEFAULT_USER_LOCATION;
  const [province, setProvince] = useState(baseLoc.province);
  const [district, setDistrict] = useState(baseLoc.district);
  const [municipality, setMunicipality] = useState(baseLoc.municipality);
  const [wardNumber, setWardNumber] = useState(baseLoc.wardNumber);

  const [demoOtp, setDemoOtp] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  const normalized = normalizeNepalPhone(phoneRaw);
  const detectedCarrier = detectNepalCarrier(normalized);
  const districtOptions = getDistrictsForProvince(province);
  const muniOptions = getMunicipalitiesForDistrict(province, district);
  const wardOptions = getWardsForMunicipality(province, district, municipality);
  const selectedLocation: SavedUserLocation = {
    province,
    district,
    municipality,
    wardNumber,
  };

  useEffect(() => {
    if (step !== 'otp' || resendIn <= 0) return;
    const timer = window.setInterval(() => {
      setResendIn((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, resendIn]);

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    const check = validateNepalMobile(phoneRaw);
    if (!check.valid || !check.carrier) {
      setPhoneError(check.error ?? 'Enter a valid 10-digit Nepali SIM number.');
      return;
    }

    setPhoneError(null);
    setOtpError(null);
    setOtpDigits(['', '', '', '', '', '']);
    setDemoOtp(generateDemoOtp());
    setResendIn(RESEND_SECONDS);
    setStep('otp');
  }

  function handleResendOtp() {
    if (resendIn > 0) return;
    setDemoOtp(generateDemoOtp());
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError(null);
    setResendIn(RESEND_SECONDS);
    otpRefs.current[0]?.focus();
  }

  function handleOtpChange(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      setOtpError(null);
      return;
    }

    const chars = clean.slice(0, 6 - index).split('');
    setOtpDigits((prev) => {
      const next = [...prev];
      chars.forEach((ch, offset) => {
        next[index + offset] = ch;
      });
      return next;
    });
    setOtpError(null);

    const nextIndex = Math.min(index + chars.length, 5);
    otpRefs.current[nextIndex]?.focus();
  }

  function handleOtpKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpPaste(e: ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtpDigits(next);
    setOtpError(null);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  }

  function handleFillDemoOtp() {
    if (!isValidOtpFormat(demoOtp)) return;
    setOtpDigits(demoOtp.split(''));
    setOtpError(null);
    otpRefs.current[5]?.focus();
  }

  function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    const code = otpDigits.join('');
    if (!isValidOtpFormat(code)) {
      setOtpError('Enter the full 6-digit verification code.');
      return;
    }
    if (code !== demoOtp) {
      setOtpError('That code does not match. Check the demo verification code shown above and try again.');
      return;
    }

    const check = validateNepalMobile(phoneRaw);
    if (!check.valid || !check.carrier) {
      setStep('phone');
      setPhoneError(check.error ?? 'Enter a valid 10-digit Nepali SIM number.');
      return;
    }

    onVerified({
      phone: check.digits,
      carrier: check.carrier,
      name: fullName.trim(),
      signedInAt: new Date().toISOString(),
      location: selectedLocation,
      authMode: 'sim_otp',
    });
  }

  function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = regName.trim();
    const cleanId = regIdentifier.trim();
    if (!cleanName) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!cleanId) {
      setRegError('Please enter an email address or 10-digit Nepali phone number.');
      return;
    }
    const isEmail = cleanId.includes('@');
    let resolvedPhone = '9841000000';
    let resolvedCarrier: NepalCarrier = 'Nepal Telecom (NTC)';
    if (!isEmail) {
      const check = validateNepalMobile(cleanId);
      if (!check.valid || !check.carrier) {
        setRegError(check.error ?? 'Enter a valid email or 10-digit Nepali phone number.');
        return;
      }
      resolvedPhone = check.digits;
      resolvedCarrier = check.carrier;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanId)) {
      setRegError('Enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters (demo local auth only).');
      return;
    }

    setRegError(null);
    const record: DemoAccountRecord = {
      id: `acct_${Date.now()}`,
      name: cleanName,
      identifier: cleanId,
      phone: resolvedPhone,
      email: isEmail ? cleanId : '',
      pwDigest: simpleLocalDigest(regPassword),
      location: selectedLocation,
      createdAt: new Date().toISOString(),
    };
    saveDemoAccount(record);

    onVerified({
      phone: resolvedPhone,
      carrier: resolvedCarrier,
      name: cleanName,
      email: isEmail ? cleanId : undefined,
      signedInAt: new Date().toISOString(),
      location: selectedLocation,
      authMode: 'account',
    });
  }

  function renderLocationSelectors(idPrefix: string) {
    return (
      <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#CBD5E1] dark:border-[#334155] p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF]">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Your Municipality &amp; Ward</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            id={`${idPrefix}-province`}
            aria-label="Province"
            value={province}
            onChange={(e) => {
              const nextProv = e.target.value;
              const nextDists = getDistrictsForProvince(nextProv);
              const firstDist = nextDists[0]?.name ?? '';
              const firstMuni = nextDists[0]?.municipalities[0]?.name ?? '';
              setProvince(nextProv);
              setDistrict(firstDist);
              setMunicipality(firstMuni);
              setWardNumber('Ward 1');
            }}
            className="sm:col-span-6 h-10 px-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {NEPAL_LOCATIONS.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            id={`${idPrefix}-district`}
            aria-label="District"
            value={district}
            onChange={(e) => {
              const nextDist = e.target.value;
              const nextMunis = getMunicipalitiesForDistrict(province, nextDist);
              setDistrict(nextDist);
              setMunicipality(nextMunis[0]?.name ?? '');
              setWardNumber('Ward 1');
            }}
            className="sm:col-span-6 h-10 px-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {districtOptions.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            id={`${idPrefix}-municipality`}
            aria-label="Municipality or Rural Municipality"
            value={municipality}
            onChange={(e) => {
              setMunicipality(e.target.value);
              setWardNumber('Ward 1');
            }}
            className="sm:col-span-8 h-10 px-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {muniOptions.map((m) => (
              <option key={m.name} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>

          <select
            id={`${idPrefix}-ward`}
            aria-label="Ward Number"
            value={wardNumber}
            onChange={(e) => setWardNumber(e.target.value)}
            className="sm:col-span-4 h-10 px-2.5 rounded-lg bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#475569] text-xs text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {wardOptions.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* Top bar with brand and theme toggle */}
      <header className="border-b border-[#CBD5E1] dark:border-[#1E293B] bg-white/95 dark:bg-[#0F172A]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/aistudio/smart-palika-primary_485c9b07.png"
              alt="SmartPalika logo"
              className="w-9 h-9 rounded-full object-contain bg-white p-0.5 shrink-0"
            />
            <span className="font-bold text-lg tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Smart<span className="text-[#1E40AF] dark:text-[#60A5FA]">Palika</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenSos && (
              <button
                type="button"
                onClick={onOpenSos}
                className="h-10 px-3 sm:px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm whitespace-nowrap"
              >
                <Siren className="w-4 h-4" aria-hidden="true" />
                <span>Emergency SOS</span>
                <span className="hidden md:inline font-normal text-white/90 text-[11px]">
                  (No login)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-10 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#F1F5F9] dark:hover:bg-[#334155] cursor-pointer transition-colors"
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#1E40AF]" aria-hidden="true" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#CBD5E1] dark:border-[#1E293B] bg-white dark:bg-[#0F172A]">
          {/* Left visual panel */}
          <div className="lg:col-span-6 relative hidden lg:flex flex-col justify-between bg-[#0F172A] min-h-[540px]">
            <SafeImage
              src={HERO_IMAGE.src}
              alt={HERO_IMAGE.alt}
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-[#0F172A]/65" aria-hidden="true" />

            <div className="relative z-10 p-8 flex flex-col justify-between h-full text-white">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#93C5FD]">
                Smart Cities &amp; Digital Governance
              </p>

              <div className="space-y-4">
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
                  Sign in with your Nepali mobile number.
                </h1>
                <p className="text-sm text-[#E2E8F0] leading-relaxed">
                  Verify your NTC, Ncell, or Smart Telecom SIM to access the live
                  citizen feedback desk and track municipal governance projects.
                </p>

                <ul className="space-y-2 pt-2 text-sm text-[#F1F5F9]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                    <span>Supports +977 Nepal Telecom (NTC), Ncell, and Smart</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                    <span>One-time 6-digit verification step</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                    <span>Keeps you signed in on this browser</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Right auth card */}
          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5">
            {/* Sign In / Register Switcher */}
            <div
              role="tablist"
              aria-label="Account access mode"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'signin'}
                onClick={() => {
                  setAuthTab('signin');
                  setRegError(null);
                }}
                className={`h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  authTab === 'signin'
                    ? 'bg-[#1E40AF] text-white'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#0F172A]/60'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'register'}
                onClick={() => {
                  setAuthTab('register');
                  setPhoneError(null);
                  setOtpError(null);
                }}
                className={`h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  authTab === 'register'
                    ? 'bg-[#1E40AF] text-white'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white/60 dark:hover:bg-[#0F172A]/60'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Register</span>
              </button>
            </div>

            {authTab === 'register' ? (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    Create your citizen account
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Select your Province, District, Municipality, and Ward to personalize notices and services.
                  </p>
                </div>

                <div className="space-y-1">
                  <label htmlFor="reg-name" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g., Ramesh Thapa"
                    className="w-full h-11 px-3 rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus:border-[#1E40AF] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="reg-identifier" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      Email or phone number
                    </label>
                    <input
                      id="reg-identifier"
                      type="text"
                      required
                      value={regIdentifier}
                      onChange={(e) => setRegIdentifier(e.target.value)}
                      placeholder="name@example.com or 9841234567"
                      className="w-full h-11 px-3 rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus:border-[#1E40AF] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="reg-password" className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      Password <span className="font-normal text-[#64748B]">(Demo local)</span>
                    </label>
                    <input
                      id="reg-password"
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full h-11 px-3 rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus:border-[#1E40AF] bg-[#F8FAFC] dark:bg-[#1E293B] text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                    />
                  </div>
                </div>

                {renderLocationSelectors('reg')}

                {regError && (
                  <p
                    role="alert"
                    className="text-xs font-medium bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3.5 py-2.5"
                  >
                    {regError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Register &amp; Enter SmartPalika</span>
                </button>

                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Demo registration saves your profile &amp; location locally in this browser. Passwords are never stored in Firestore or sent to any server.
                  </span>
                </p>
              </form>
            ) : step === 'phone' ? (
              <form onSubmit={handleSendOtp} noValidate className="space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                    <span>Step 1 of 2 · Nepali SIM Login</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    Enter your mobile number
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                    Use any 10-digit NTC, Ncell, or Smart Telecom SIM number.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-phone"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
                  >
                    Nepali SIM number
                  </label>
                  <div className="flex items-stretch rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus-within:border-[#1E40AF] dark:focus-within:border-[#60A5FA] bg-[#F8FAFC] dark:bg-[#1E293B] overflow-hidden">
                    <span className="px-3.5 flex items-center gap-1.5 bg-[#E2E8F0] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] font-mono font-semibold text-sm border-r border-[#CBD5E1] dark:border-[#334155] shrink-0">
                      <span>NP</span>
                      <span>+977</span>
                    </span>
                    <input
                      id="sim-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={formatNepalPhone(phoneRaw)}
                      onChange={(e) => {
                        setPhoneRaw(e.target.value);
                        setPhoneError(null);
                      }}
                      placeholder="984-123-4567"
                      className="flex-1 min-w-0 h-12 px-3.5 bg-transparent text-[#0F172A] dark:text-[#F8FAFC] font-mono text-base tracking-wide focus:outline-none"
                    />
                  </div>

                  {/* Carrier detection row */}
                  <div className="min-h-[24px] flex items-center justify-between gap-2 pt-0.5 text-xs">
                    {detectedCarrier ? (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded font-semibold ${getCarrierBadgeClass(
                          detectedCarrier,
                        )}`}
                      >
                        {detectedCarrier}
                      </span>
                    ) : (
                      <span className="text-[#64748B] dark:text-[#94A3B8]">
                        Prefixes: 984/985/986/974–976 · 980/981/982/970 · 961/962/988
                      </span>
                    )}
                    <span className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums shrink-0">
                      {normalized.length}/10
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sim-name"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0]"
                  >
                    Full name <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">(optional)</span>
                  </label>
                  <input
                    id="sim-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Sita Maharjan"
                    className="w-full h-12 px-3.5 rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus:border-[#1E40AF] dark:focus:border-[#60A5FA] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] text-base focus:outline-none"
                  />
                </div>

                {renderLocationSelectors('signin')}

                {phoneError && (
                  <p
                    role="alert"
                    className="text-sm font-medium bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3.5 py-2.5"
                  >
                    {phoneError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[50px] px-5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>Send Verification Code</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-start gap-2 pt-1">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Prototype mode: verification codes are generated locally in your browser. No real SMS is sent.
                  </span>
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtpError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline cursor-pointer mb-1"
                  >
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Change number</span>
                  </button>

                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    Verify 6-digit code
                  </h2>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {maskNepalPhone(normalized)}
                    </span>
                    {detectedCarrier && (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${getCarrierBadgeClass(
                          detectedCarrier,
                        )}`}
                      >
                        {detectedCarrier}
                      </span>
                    )}
                  </p>
                </div>

                {/* Clear local demo OTP banner (amber background + dark navy text) */}
                <div
                  role="note"
                  className="bg-[#FEF3C7] border border-[#F59E0B] text-[#0F172A] rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2 text-sm">
                    <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#0F172A]" aria-hidden="true" />
                    <span>
                      Demo code (no real SMS sent):{' '}
                      <strong className="font-mono tracking-wider">{demoOtp}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillDemoOtp}
                    className="h-8 px-3 rounded bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] cursor-pointer shrink-0"
                  >
                    Fill code
                  </button>
                </div>

                {/* 6-digit OTP inputs */}
                <fieldset className="space-y-2">
                  <legend className="text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                    Verification code
                  </legend>
                  <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label={`Digit ${index + 1}`}
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        onPaste={handleOtpPaste}
                        className="w-full h-12 sm:h-14 text-center font-mono text-xl font-bold rounded-lg border-2 border-[#CBD5E1] dark:border-[#334155] focus:border-[#1E40AF] dark:focus:border-[#60A5FA] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                      />
                    ))}
                  </div>
                </fieldset>

                {otpError && (
                  <p
                    role="alert"
                    className="text-sm font-medium bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3.5 py-2.5"
                  >
                    {otpError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[50px] px-5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-base inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>Verify &amp; Continue</span>
                </button>

                <div className="flex items-center justify-between text-sm pt-1">
                  <span className="text-[#64748B] dark:text-[#94A3B8]">
                    Did not receive a code?
                  </span>
                  <button
                    type="button"
                    disabled={resendIn > 0}
                    onClick={handleResendOtp}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#1E40AF] dark:text-[#60A5FA] disabled:text-[#64748B] dark:disabled:text-[#64748B] disabled:cursor-not-allowed cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="tabular-nums">
                      {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
