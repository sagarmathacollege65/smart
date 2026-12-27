import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Car, ParkingSquare, QrCode, X } from 'lucide-react';
import {
  VEHICLE_TYPE_OPTIONS,
  type ActiveParkingSession,
  type ParkingLot,
  type ParkingVehicleType,
} from '../data/parkingData.ts';
import {
  generateParkingQrCode,
  generateParkingReceiptId,
  validateNumberPlate,
  validateSlotNumber,
} from '../utils/parkingLogic.ts';

interface ParkingCheckInModalProps {
  lot: ParkingLot;
  existingHistoryCount: number;
  onClose: () => void;
  onStartSession: (session: ActiveParkingSession) => void;
}

type CheckInStep = 'vehicle' | 'camera_qr' | 'slot';

const STEP_ITEMS: { id: CheckInStep; label: string }[] = [
  { id: 'vehicle', label: '1. Vehicle' },
  { id: 'camera_qr', label: '2. QR Scan' },
  { id: 'slot', label: '3. Slot & Timer' },
];

export function ParkingCheckInModal({
  lot,
  existingHistoryCount,
  onClose,
  onStartSession,
}: ParkingCheckInModalProps) {
  const [step, setStep] = useState<CheckInStep>('vehicle');
  const [vehicleType, setVehicleType] = useState<ParkingVehicleType>('bike');
  const [plateInput, setPlateInput] = useState('');
  const [vehicleError, setVehicleError] = useState<string | null>(null);

  const [cameraState, setCameraState] = useState<'idle' | 'active' | 'denied'>('idle');
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [verifiedQr, setVerifiedQr] = useState<string | null>(null);

  const [slotInput, setSlotInput] = useState(lot.sampleSlots[0] ?? 'A-01');
  const [slotError, setSlotError] = useState<string | null>(null);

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

  const currentVehicleMeta =
    VEHICLE_TYPE_OPTIONS.find((v) => v.id === vehicleType) ?? VEHICLE_TYPE_OPTIONS[0];

  function handleVehicleNext(e: FormEvent) {
    e.preventDefault();
    const check = validateNumberPlate(plateInput);
    if (!check.valid) {
      setVehicleError(check.error);
      return;
    }
    setPlateInput(check.cleaned);
    setVehicleError(null);
    setStep('camera_qr');
  }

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
        'Camera permission was declined or unavailable. Tap "Simulate QR Scan (Demo)" below to verify the parking lot QR code.',
      );
    }
  }

  function handleVerifyQr() {
    stopCamera();
    setVerifiedQr(generateParkingQrCode(lot.code));
    setStep('slot');
  }

  function handleConfirmSlot(e: FormEvent) {
    e.preventDefault();
    const check = validateSlotNumber(slotInput);
    if (!check.valid) {
      setSlotError(check.error);
      return;
    }

    const session: ActiveParkingSession = {
      id: generateParkingReceiptId(existingHistoryCount),
      lotId: lot.id,
      lotCode: lot.code,
      lotName: lot.name,
      city: lot.city,
      vehicleType,
      plateNumber: plateInput.trim().toUpperCase(),
      slotNumber: check.cleaned,
      qrCode: verifiedQr ?? generateParkingQrCode(lot.code),
      startedAt: Date.now(),
    };
    onStartSession(session);
  }

  const stepIdx = STEP_ITEMS.findIndex((s) => s.id === step);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="parking-checkin-title"
        className="w-full max-w-xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-2xl shadow-xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#1E293B] flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              {lot.code} · {lot.city}
            </p>
            <h2
              id="parking-checkin-title"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Park at {lot.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close parking check-in"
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
        <nav
          aria-label="Parking check-in steps"
          className="px-5 py-3 bg-[#F8FAFC] dark:bg-[#0B1120] border-b border-[#E2E8F0] dark:border-[#1E293B] grid grid-cols-3 gap-2 text-xs font-semibold"
        >
          {STEP_ITEMS.map((item, idx) => {
            const active = item.id === step;
            const done = stepIdx > idx;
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

        <div className="p-5 sm:p-6 space-y-4">
          {/* STEP 1: VEHICLE TYPE & NUMBER PLATE */}
          {step === 'vehicle' && (
            <form onSubmit={handleVehicleNext} className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-[#475569] dark:text-[#94A3B8]">
                <Car className="w-4 h-4 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>Tell us which vehicle you are parking and its number plate.</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {VEHICLE_TYPE_OPTIONS.map((opt) => {
                  const active = opt.id === vehicleType;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setVehicleType(opt.id)}
                      className={`p-2.5 rounded-lg border text-xs font-semibold text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-[#1E293B] border-[#1E40AF] dark:border-[#60A5FA] text-[#1E40AF] dark:text-[#93C5FD]'
                          : 'bg-[#F8FAFC] dark:bg-[#1E293B]/40 border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="pk-plate"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Vehicle number plate
                </label>
                <input
                  id="pk-plate"
                  type="text"
                  autoFocus
                  value={plateInput}
                  onChange={(e) => {
                    setPlateInput(e.target.value);
                    setVehicleError(null);
                  }}
                  placeholder={`e.g., ${currentVehicleMeta.examplePlate}`}
                  className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {vehicleError && (
                  <p className="text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] mt-1">
                    {vehicleError}
                  </p>
                )}
              </div>

              <div className="rounded-lg bg-[#F0FDFA] dark:bg-[#134E4A]/40 border border-[#0F766E] px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F0FDFA]">
                <strong>Pricing rule:</strong> First <strong>2 hours free</strong> (NPR 0). After 2 hours: <strong>NPR 10 per hour</strong>.
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-4 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white font-semibold text-sm cursor-pointer"
              >
                Continue to Parking QR Scan
              </button>
            </form>
          )}

          {/* STEP 2: CAMERA & QR VERIFICATION */}
          {step === 'camera_qr' && (
            <div className="space-y-4">
              <div className="text-center space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  Scan parking gate QR code
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
                  Vehicle <strong className="font-mono">{plateInput}</strong> · Allow camera access to scan <strong>{lot.code}</strong> entry QR.
                </p>
              </div>

              <div className="relative rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#0F172A] aspect-[16/10] max-h-56 w-full overflow-hidden flex items-center justify-center">
                {cameraState === 'active' ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute w-36 h-36 border-2 border-[#2DD4BF] rounded-xl pointer-events-none"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <div className="text-center text-[#E2E8F0] space-y-2 p-4">
                    <QrCode className="w-12 h-12 mx-auto text-[#2DD4BF]" aria-hidden="true" />
                    <p className="text-xs font-mono text-[#94A3B8]">
                      Gate QR: {generateParkingQrCode(lot.code)}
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
                    onClick={handleVerifyQr}
                    className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" aria-hidden="true" />
                    <span>Confirm Gate QR</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleVerifyQr}
                  className="flex-1 min-h-[48px] px-4 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  <span>Simulate QR Scan (Demo)</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: ENTER ASSIGNED PARKING SLOT NUMBER */}
          {step === 'slot' && (
            <form onSubmit={handleConfirmSlot} className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  QR verified: {verifiedQr}
                </p>
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
                  <ParkingSquare className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Enter your parking slot number</span>
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  Enter the given slot number for <strong>{plateInput}</strong> to start your <strong>2-hour free timer</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  Quick select open slot
                </p>
                <div className="flex flex-wrap gap-2">
                  {lot.sampleSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setSlotInput(slot);
                        setSlotError(null);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border cursor-pointer ${
                        slotInput.toUpperCase() === slot
                          ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                          : 'bg-[#F8FAFC] dark:bg-[#1E293B] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F8FAFC]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="pk-slot"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Assigned parking slot number
                </label>
                <input
                  id="pk-slot"
                  type="text"
                  autoFocus
                  value={slotInput}
                  onChange={(e) => {
                    setSlotInput(e.target.value);
                    setSlotError(null);
                  }}
                  placeholder="e.g., B-14"
                  className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm font-mono uppercase text-[#0F172A] dark:text-[#F8FAFC]"
                />
                {slotError && (
                  <p className="text-xs font-medium text-[#DC2626] dark:text-[#FCA5A5] mt-1">
                    {slotError}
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
                  className="h-11 px-6 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer"
                >
                  Confirm Slot &amp; Start 2-Hr Free Timer
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
