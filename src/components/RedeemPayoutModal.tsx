import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Landmark,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { NEPAL_BANKS, PAYOUT_OPTIONS } from '../data/bottleMachines.ts';
import type {
  BottleDepositCounts,
  BottleMachine,
  PayoutProviderId,
  PayoutRecord,
} from '../types/modules.ts';
import {
  BOTTLE_RATES,
  calculateDepositTotal,
  generateMachineQrCode,
  generatePayoutRef,
  validatePayoutAccount,
} from '../utils/bottleLogic.ts';
import {
  generateDemoOtp,
  isValidOtpFormat,
  maskNepalPhone,
} from '../utils/phoneAuth.ts';

interface RedeemPayoutModalProps {
  machine: BottleMachine;
  userPhone: string;
  existingPayoutCount: number;
  onClose: () => void;
  onComplete: (record: PayoutRecord) => void;
}

type RedeemStep = 'camera_qr' | 'otp' | 'bottles' | 'payout' | 'receipt';

const STEP_LABELS: { id: RedeemStep; label: string }[] = [
  { id: 'camera_qr', label: '1. QR Scan' },
  { id: 'otp', label: '2. OTP' },
  { id: 'bottles', label: '3. Bottles' },
  { id: 'payout', label: '4. Payout' },
];

export function RedeemPayoutModal({
  machine,
  userPhone,
  existingPayoutCount,
  onClose,
  onComplete,
}: RedeemPayoutModalProps) {
  const [step, setStep] = useState<RedeemStep>('camera_qr');
  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'denied'>('idle');
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [scannedQr, setScannedQr] = useState<string | null>(null);

  const [demoOtp, setDemoOtp] = useState<string>(() => generateDemoOtp());
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);

  const [counts, setCounts] = useState<BottleDepositCounts>({
    pet_bottle: 6,
    glass_bottle: 2,
    aluminum_can: 2,
  });

  const [providerId, setProviderId] = useState<PayoutProviderId>('esewa');
  const [accountInput, setAccountInput] = useState(userPhone);
  const [selectedBank, setSelectedBank] = useState<string>(NEPAL_BANKS[0]);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PayoutRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function handleAllowCamera() {
    setCameraMessage(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraState('denied');
      setCameraMessage(
        'Camera access is unavailable in this browser. Use the demo QR scan button below to continue.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraState('active');
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraState('denied');
      setCameraMessage(
        'Camera permission was declined or no camera was found. You can still scan the machine QR code using the demo button below.',
      );
    }
  }

  function handleConfirmQrScan() {
    stopCamera();
    setScannedQr(generateMachineQrCode(machine.code));
    setStep('otp');
  }

  function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    const cleaned = otpInput.replace(/\D/g, '');
    if (!isValidOtpFormat(cleaned)) {
      setOtpError('Enter the 6-digit OTP code.');
      return;
    }
    if (cleaned !== demoOtp) {
      setOtpError('That code does not match the demo OTP shown above.');
      return;
    }
    setOtpError(null);
    setStep('bottles');
  }

  function adjustCount(key: keyof BottleDepositCounts, delta: number) {
    setCounts((prev) => ({
      ...prev,
      [key]: Math.max(0, Math.min(200, prev[key] + delta)),
    }));
  }

  const deposit = calculateDepositTotal(counts);
  const selectedProvider =
    PAYOUT_OPTIONS.find((opt) => opt.id === providerId) ?? PAYOUT_OPTIONS[0];

  function handleProviderChange(nextId: PayoutProviderId) {
    setProviderId(nextId);
    setPayoutError(null);
    if (nextId === 'esewa' || nextId === 'khalti' || nextId === 'ime_pay') {
      setAccountInput(userPhone);
    } else {
      setAccountInput('');
    }
  }

  function handleConfirmPayout(e: FormEvent) {
    e.preventDefault();
    if (deposit.totalNpr <= 0) {
      setPayoutError('Add at least one bottle or can before redeeming NPR.');
      return;
    }

    const check = validatePayoutAccount(
      providerId,
      accountInput,
      selectedProvider.kind === 'banking' ? selectedBank : undefined,
    );
    if (!check.valid) {
      setPayoutError(check.error);
      return;
    }

    const record: PayoutRecord = {
      id: generatePayoutRef(existingPayoutCount),
      machineCode: machine.code,
      machineName: machine.name,
      totalBottles: deposit.totalBottles,
      amountNpr: deposit.totalNpr,
      providerId,
      providerLabel: selectedProvider.name,
      maskedAccount: check.masked,
      redeemedAt: 'Just now',
    };

    setPayoutError(null);
    setReceipt(record);
    onComplete(record);
    setStep('receipt');
  }

  const currentStepIdx = STEP_LABELS.findIndex((s) => s.id === step);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="redeem-modal-title"
        className="w-full max-w-2xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-2xl shadow-xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              {machine.code} · {machine.city}
            </p>
            <h2
              id="redeem-modal-title"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Redeem NPR at {machine.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close redeem modal"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-9 h-9 rounded-lg border border-[#CBD5E1] dark:border-[#334155] flex items-center justify-center text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Stepper */}
        {step !== 'receipt' && (
          <nav
            aria-label="Redeem progress"
            className="px-5 py-3 bg-[#F8FAFC] dark:bg-[#0B1120] border-b border-[#E2E8F0] dark:border-[#1E293B] grid grid-cols-4 gap-2 text-xs font-semibold"
          >
            {STEP_LABELS.map((item, idx) => {
              const active = item.id === step;
              const done = currentStepIdx > idx;
              return (
                <div
                  key={item.id}
                  className={`px-2 py-1.5 rounded-md text-center truncate ${
                    active
                      ? 'bg-[#1E40AF] text-white'
                      : done
                        ? 'bg-[#0F766E]/15 text-[#0F766E] dark:text-[#2DD4BF]'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {item.label}
                </div>
              );
            })}
          </nav>
        )}

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* STEP 1: CAMERA ACCESS & QR SCAN */}
          {step === 'camera_qr' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Allow camera access to scan the machine QR code
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  Point your camera at the QR sticker on <strong>{machine.code}</strong> to unlock the bottle deposit hatch.
                </p>
              </div>

              <div className="relative rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#0F172A] aspect-[16/10] max-h-60 w-full overflow-hidden flex items-center justify-center">
                {cameraState === 'active' ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute w-36 h-36 sm:w-44 sm:h-44 border-2 border-[#2DD4BF] rounded-xl pointer-events-none"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <div className="text-center text-[#E2E8F0] space-y-2 p-4">
                    <QrCode className="w-12 h-12 mx-auto text-[#2DD4BF]" aria-hidden="true" />
                    <p className="text-xs font-mono text-[#94A3B8]">
                      QR Target: {generateMachineQrCode(machine.code)}
                    </p>
                  </div>
                )}
              </div>

              {cameraMessage && (
                <p
                  role="note"
                  className="text-xs bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3 py-2"
                >
                  {cameraMessage}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {cameraState !== 'active' ? (
                  <button
                    type="button"
                    onClick={handleAllowCamera}
                    className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Allow Camera Access</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmQrScan}
                    className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    <span>Capture QR Code</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleConfirmQrScan}
                  className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#334155]"
                >
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  <span>Simulate QR Scan (Demo)</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: OTP VERIFICATION */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  QR verified: {scannedQr}
                </p>
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Verify 6-digit OTP</span>
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  Enter the one-time code sent to your Nepali SIM ({maskNepalPhone(userPhone)}).
                </p>
              </div>

              <div className="rounded-lg bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-2.5 text-sm text-[#0F172A] flex items-center justify-between gap-2">
                <span>
                  Demo OTP code: <strong className="font-mono tracking-widest">{demoOtp}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDemoOtp(generateDemoOtp());
                    setOtpInput('');
                    setOtpError(null);
                  }}
                  className="text-xs font-semibold underline cursor-pointer"
                >
                  Resend
                </button>
              </div>

              <div>
                <label
                  htmlFor="rvm-otp"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  6-digit OTP
                </label>
                <input
                  id="rvm-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setOtpError(null);
                  }}
                  placeholder="Enter 6 digits"
                  className="w-full h-12 px-4 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-lg font-mono tracking-[0.35em] text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {otpError && (
                  <p className="text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] mt-1">
                    {otpError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('camera_qr')}
                  className="h-11 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Verify &amp; Unlock Machine
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PUT ALL BOTTLES */}
          {step === 'bottles' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Put your bottles &amp; cans in the machine
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  Confirm the count of every item deposited so we can transfer the exact NPR value.
                </p>
              </div>

              <div className="space-y-2.5">
                {(Object.keys(BOTTLE_RATES) as (keyof BottleDepositCounts)[]).map((key) => {
                  const info = BOTTLE_RATES[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155]"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {info.label}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                          NPR {info.npr} per item · {info.co2Kg} kg CO₂ saved
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${info.label}`}
                          onClick={() => adjustCount(key, -1)}
                          className="w-9 h-9 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                        >
                          <Minus className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <span className="w-9 text-center font-mono font-bold text-base text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                          {counts[key]}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${info.label}`}
                          onClick={() => adjustCount(key, 1)}
                          className="w-9 h-9 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#0F172A] flex items-center justify-center text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                        >
                          <Plus className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-[#F0FDFA] dark:bg-[#134E4A]/40 border border-[#0F766E] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E] dark:text-[#2DD4BF]">
                    Ready to redeem ({deposit.totalBottles} items)
                  </p>
                  <p className="text-2xl font-extrabold font-mono text-[#0F172A] dark:text-[#F0FDFA] tabular-nums">
                    NPR {deposit.totalNpr}
                  </p>
                </div>
                <p className="text-xs font-medium text-[#334155] dark:text-[#CCFBF1]">
                  Est. {deposit.co2Kg} kg CO₂ avoided
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('otp')}
                  className="h-11 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={deposit.totalNpr <= 0}
                  onClick={() => setStep('payout')}
                  className="h-11 px-6 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  Done Putting Bottles · Choose Payout
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: CHOOSE ESEWA / KHALTI / ONLINE BANKING */}
          {step === 'payout' && (
            <form onSubmit={handleConfirmPayout} className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Choose how to receive NPR {deposit.totalNpr}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                    Select eSewa, Khalti, IME Pay, ConnectIPS, or any Nepali mobile banking account.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-[#CCFBF1] text-[#0F172A] font-mono text-sm font-bold whitespace-nowrap">
                  NPR {deposit.totalNpr}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYOUT_OPTIONS.map((opt) => {
                  const selected = opt.id === providerId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleProviderChange(opt.id)}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer flex items-start gap-2.5 ${
                        opt.id === 'mobile_banking' ? 'sm:col-span-2' : ''
                      } ${
                        selected
                          ? 'bg-[#EFF6FF] dark:bg-[#1E293B] border-[#1E40AF] dark:border-[#60A5FA]'
                          : 'bg-[#F8FAFC] dark:bg-[#1E293B]/40 border-[#CBD5E1] dark:border-[#334155] hover:border-[#94A3B8]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#1E40AF] text-white'
                            : 'bg-white dark:bg-[#0F172A] text-[#0F766E] dark:text-[#2DD4BF] border border-[#E2E8F0] dark:border-[#334155]'
                        }`}
                      >
                        {opt.id === 'connect_ips' ? (
                          <Landmark className="w-4 h-4" aria-hidden="true" />
                        ) : opt.id === 'mobile_banking' ? (
                          <Smartphone className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Wallet className="w-4 h-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {opt.name}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-snug">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {selectedProvider.kind === 'banking' && (
                <div>
                  <label
                    htmlFor="payout-bank"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    Select bank
                  </label>
                  <select
                    id="payout-bank"
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  >
                    {NEPAL_BANKS.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="payout-account"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  {selectedProvider.accountLabel}
                </label>
                <input
                  id="payout-account"
                  type="text"
                  value={accountInput}
                  onChange={(e) => {
                    setAccountInput(e.target.value);
                    setPayoutError(null);
                  }}
                  placeholder={selectedProvider.accountPlaceholder}
                  className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm font-mono text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {payoutError && (
                  <p className="text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] mt-1">
                    {payoutError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep('bottles')}
                  className="h-11 px-4 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Transfer NPR {deposit.totalNpr} via {selectedProvider.name}
                </button>
              </div>
              <p className="text-[11px] text-center text-[#64748B] dark:text-[#94A3B8]">
                Local demo payout workflow — no real money or banking credentials are processed.
              </p>
            </form>
          )}

          {/* RECEIPT */}
          {step === 'receipt' && receipt && (
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 rounded-full bg-[#DCFCE7] text-[#166534] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Demo Payout Completed!
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  NPR <strong>{receipt.amountNpr}</strong> queued for <strong>{receipt.providerLabel}</strong> ({receipt.maskedAccount}).
                </p>
              </div>

              <dl className="max-w-sm mx-auto text-left bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Reference ID</dt>
                  <dd className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">{receipt.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Machine</dt>
                  <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{receipt.machineCode}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Items recycled</dt>
                  <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{receipt.totalBottles} bottles/cans</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#64748B] dark:text-[#94A3B8]">Payout method</dt>
                  <dd className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">{receipt.providerLabel}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-8 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
