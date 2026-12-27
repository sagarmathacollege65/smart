import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  LogOut,
  MapPin,
  ParkingSquare,
  QrCode,
} from 'lucide-react';
import {
  PARKING_LOTS,
  VEHICLE_TYPE_OPTIONS,
  type ActiveParkingSession,
  type CompletedParkingRecord,
} from '../data/parkingData.ts';
import {
  calculateParkingFee,
  formatDuration,
  formatShortDuration,
} from '../utils/parkingLogic.ts';
import { NepalParkingMap } from './NepalParkingMap.tsx';
import { ParkingCheckInModal } from './ParkingCheckInModal.tsx';

const PARKING_STORAGE_KEY = 'innovate-nepal-parking-v2';

interface StoredParking {
  active: ActiveParkingSession | null;
  history: CompletedParkingRecord[];
}

function loadParkingState(): StoredParking {
  try {
    const raw = window.localStorage.getItem(PARKING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredParking>;
      return {
        active: parsed.active ?? null,
        history: Array.isArray(parsed.history) ? parsed.history : [],
      };
    }
  } catch {
    // Fallback cleanly.
  }
  return { active: null, history: [] };
}

interface ParkingSectionProps {
  darkMode?: boolean;
}

export function ParkingSection({ darkMode = false }: ParkingSectionProps) {
  const [store, setStore] = useState<StoredParking>(loadParkingState);
  const [selectedLotId, setSelectedLotId] = useState<string>(PARKING_LOTS[0].id);
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [lastReceipt, setLastReceipt] = useState<CompletedParkingRecord | null>(null);
  const [previewHours, setPreviewHours] = useState<number>(3);

  useEffect(() => {
    try {
      window.localStorage.setItem(PARKING_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage errors.
    }
  }, [store]);

  useEffect(() => {
    if (!store.active) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [store.active]);

  const cities = useMemo(
    () => ['All', ...Array.from(new Set(PARKING_LOTS.map((l) => l.city)))],
    [],
  );

  const visibleLots = useMemo(
    () =>
      cityFilter === 'All'
        ? PARKING_LOTS
        : PARKING_LOTS.filter((lot) => lot.city === cityFilter),
    [cityFilter],
  );

  const selectedLot =
    PARKING_LOTS.find((l) => l.id === selectedLotId) ?? PARKING_LOTS[0];

  const activeFee = store.active
    ? calculateParkingFee(nowMs - store.active.startedAt)
    : null;
  const previewFee = calculateParkingFee(previewHours * 3600 * 1000);

  function handleStartSession(session: ActiveParkingSession) {
    setStore((prev) => ({ ...prev, active: session }));
    setNowMs(session.startedAt);
    setLastReceipt(null);
    setShowCheckIn(false);
  }

  function handleCheckOut() {
    if (!store.active) return;
    const fee = calculateParkingFee(Date.now() - store.active.startedAt);
    const record: CompletedParkingRecord = {
      id: store.active.id,
      lotCode: store.active.lotCode,
      lotName: store.active.lotName,
      city: store.active.city,
      vehicleType: store.active.vehicleType,
      plateNumber: store.active.plateNumber,
      slotNumber: store.active.slotNumber,
      durationLabel: formatShortDuration(fee.elapsedSeconds),
      billableHours: fee.billableHours,
      totalNpr: fee.totalNpr,
      checkedOutAt: 'Just now',
    };
    setStore((prev) => ({
      active: null,
      history: [record, ...prev.history],
    }));
    setLastReceipt(record);
  }

  const activeVehicleLabel = store.active
    ? VEHICLE_TYPE_OPTIONS.find((v) => v.id === store.active?.vehicleType)?.label ??
      store.active.vehicleType
    : '';

  return (
    <div className="space-y-6">
      {/* Live Active Parking Timer Card */}
      {store.active && activeFee && (
        <section
          aria-live="polite"
          className={`rounded-2xl p-5 sm:p-6 border-2 space-y-4 ${
            activeFee.isFree
              ? 'bg-[#F0FDFA] dark:bg-[#134E4A]/40 border-[#0F766E]'
              : 'bg-[#FEF3C7] dark:bg-[#78350F]/40 border-[#F59E0B]'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#5EEAD4]">
                {activeFee.isFree
                  ? 'Active Parking · Free 2-Hour Window'
                  : 'Active Parking · Overtime Charging (NPR 10/hr)'}
              </p>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {store.active.lotName} · Slot{' '}
                <span className="font-mono">{store.active.slotNumber}</span>
              </h2>
              <p className="text-sm text-[#334155] dark:text-[#E2E8F0]">
                {activeVehicleLabel} · Plate{' '}
                <strong className="font-mono">{store.active.plateNumber}</strong> · QR{' '}
                <span className="font-mono text-xs">{store.active.qrCode}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleCheckOut}
              className="min-h-[48px] px-5 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Check Out &amp; Stop Timer</span>
            </button>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl bg-white/90 dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] p-3.5">
              <dt className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1">
                <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Elapsed time</span>
              </dt>
              <dd className="text-2xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                {formatDuration(activeFee.elapsedSeconds)}
              </dd>
            </div>

            <div className="rounded-xl bg-white/90 dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] p-3.5">
              <dt className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {activeFee.isFree ? 'Free time remaining' : 'Overtime'}
              </dt>
              <dd className="text-2xl font-extrabold font-mono tabular-nums text-[#0F766E] dark:text-[#2DD4BF] mt-0.5">
                {activeFee.isFree
                  ? formatDuration(activeFee.freeRemainingSeconds)
                  : formatDuration(activeFee.overtimeSeconds)}
              </dd>
            </div>

            <div className="rounded-xl bg-white/90 dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] p-3.5">
              <dt className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Current charge
              </dt>
              <dd className="text-2xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                NPR {activeFee.totalNpr}{' '}
                <span className="text-xs font-medium text-[#64748B]">
                  {activeFee.isFree ? '(Free)' : `(${activeFee.billableHours} hr)`}
                </span>
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Checkout Receipt Banner */}
      {lastReceipt && !store.active && (
        <div
          role="status"
          className="rounded-xl bg-[#CCFBF1] dark:bg-[#134E4A] border border-[#0F766E] p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#0F172A] dark:text-[#F0FDFA]"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-[#0F766E] dark:text-[#5EEAD4] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">
                Checked out from {lastReceipt.lotName} (Slot {lastReceipt.slotNumber})
              </p>
              <p className="text-xs mt-0.5">
                Plate <strong className="font-mono">{lastReceipt.plateNumber}</strong> · Parked {lastReceipt.durationLabel} · Total due:{' '}
                <strong className="font-mono">
                  NPR {lastReceipt.totalNpr} {lastReceipt.totalNpr === 0 ? '(within 2-hr free window)' : ''}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastReceipt(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Nepal Parking Map + Selected Lot Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <NepalParkingMap
            lots={PARKING_LOTS}
            selectedLotId={selectedLotId}
            cityFilter={cityFilter}
            darkMode={darkMode}
            onSelectLot={setSelectedLotId}
          />
        </div>

        <aside className="xl:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-mono font-semibold text-[#1E40AF] dark:text-[#93C5FD]">
                {selectedLot.code}
                {selectedLot.city === 'Butwal' ? ' · My Location' : ''}
              </p>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                {selectedLot.name}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectedLot.address}</span>
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${
                selectedLot.status === 'open'
                  ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                  : 'bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B]'
              }`}
            >
              {selectedLot.status === 'open' ? 'Open' : 'Filling'}
            </span>
          </div>

          <p className="text-3xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {selectedLot.availableSlots}{' '}
            <span className="text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">
              of {selectedLot.totalSlots} slots free
            </span>
          </p>

          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#E2E8F0] dark:border-[#334155] px-3 py-2">
            <strong>{selectedLot.vehicleTypes}</strong>
            <br />
            First 2 hours: <strong>Free (NPR 0)</strong> · After 2 hours: <strong>NPR 10 / hr</strong>
          </p>

          <button
            type="button"
            disabled={Boolean(store.active)}
            onClick={() => setShowCheckIn(true)}
            className="w-full min-h-[50px] px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:bg-[#94A3B8] disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {store.active
                ? 'Check Out Active Vehicle First'
                : 'Park Vehicle (QR Check-in)'}
            </span>
          </button>

          {/* Transparent fee calculator */}
          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
              <label htmlFor="fee-preview-hrs">Fee estimator</label>
              <span className="font-mono">
                {previewHours} {previewHours === 1 ? 'hr' : 'hrs'} →{' '}
                <strong className={previewFee.totalNpr === 0 ? 'text-[#0F766E]' : 'text-[#B45309]'}>
                  NPR {previewFee.totalNpr}
                </strong>
              </span>
            </div>
            <input
              id="fee-preview-hrs"
              type="range"
              min={1}
              max={8}
              step={1}
              value={previewHours}
              onChange={(e) => setPreviewHours(Number(e.target.value))}
              className="w-full accent-[#1E40AF]"
            />
          </div>
        </aside>
      </div>

      {/* Attached national density reference map */}
      <figure className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 space-y-2.5">
        <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase tracking-wider">
            National parking zone coverage map
          </span>
          <span className="text-[#475569] dark:text-[#94A3B8]">
            Dense green markers indicate municipal parking clusters across Nepal (Butwal pinned as My Location)
          </span>
        </figcaption>
        <div className="overflow-hidden rounded-lg border border-[#334155] bg-[#0B1120]">
          <img
            src="/assets/aistudio/image_07ce963f.png"
            alt="Nepal national parking coverage map showing dense green dots centered around Butwal, Lumbini, Madhesh, Koshi, Bagmati, and Sudurpashchim"
            className="w-full h-auto block object-cover"
          />
        </div>
      </figure>

      {/* Filter parking lots by place */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <ParkingSquare className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
            <span>Choose a parking area ({visibleLots.length})</span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {cities.map((city) => {
            const active = city === cityFilter;
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setCityFilter(city);
                  const firstMatch =
                    city === 'All'
                      ? PARKING_LOTS[0]
                      : PARKING_LOTS.find((l) => l.city === city);
                  if (firstMatch) setSelectedLotId(firstMatch.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                {city === 'Butwal' ? 'Butwal (My Location)' : city}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleLots.map((lot) => {
            const pct = Math.round(((lot.totalSlots - lot.availableSlots) / lot.totalSlots) * 100);
            const isSelected = lot.id === selectedLotId;
            return (
              <article
                key={lot.id}
                className={`bg-white dark:bg-[#0F172A] rounded-xl p-4 border space-y-3 transition-colors ${
                  isSelected
                    ? 'border-[#1E40AF] dark:border-[#60A5FA] ring-1 ring-[#1E40AF]/25'
                    : 'border-[#CBD5E1] dark:border-[#1E293B]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                      {lot.city}
                      {lot.city === 'Butwal' ? ' · My Location' : ''}
                    </p>
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      {lot.name}
                    </h3>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold whitespace-nowrap ${
                      lot.status === 'open'
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#F59E0B] text-[#0F172A]'
                    }`}
                  >
                    {lot.status === 'open' ? 'Open' : 'Filling'}
                  </span>
                </div>

                <p className="text-xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
                  {lot.availableSlots}{' '}
                  <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                    of {lot.totalSlots} slots free
                  </span>
                </p>

                <div className="w-full h-2 bg-[#E2E8F0] dark:bg-[#1E293B] rounded-full overflow-hidden">
                  <div
                    className={lot.status === 'open' ? 'h-full bg-[#0F766E]' : 'h-full bg-[#F59E0B]'}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                    {lot.vehicleTypes}
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(store.active)}
                    onClick={() => {
                      setSelectedLotId(lot.id);
                      setShowCheckIn(true);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#1E293B] hover:bg-[#1E40AF] hover:text-white text-[#1E40AF] dark:text-[#93C5FD] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    Park here
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Parking History */}
      {store.history.length > 0 && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Recent parking history
          </h2>
          <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {store.history.map((rec) => (
              <li key={`${rec.id}-${rec.plateNumber}`} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {rec.lotName} · Slot {rec.slotNumber} ·{' '}
                    <span className="font-mono">{rec.plateNumber}</span>
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {rec.id} · {rec.durationLabel} · {rec.checkedOutAt}
                  </p>
                </div>
                <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  NPR {rec.totalNpr}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {showCheckIn && (
        <ParkingCheckInModal
          lot={selectedLot}
          existingHistoryCount={store.history.length}
          onClose={() => setShowCheckIn(false)}
          onStartSession={handleStartSession}
        />
      )}
    </div>
  );
}
