import { useEffect, useState, type FormEvent } from 'react';
import {
  Coins,
  Gift,
  Leaf,
  MapPin,
  PlusCircle,
  QrCode,
  Recycle,
  Wallet,
} from 'lucide-react';
import { BOTTLE_MACHINES } from '../data/bottleMachines.ts';
import { RECYCLING_MATERIALS, REWARD_OFFERS } from '../data/moduleData.ts';
import type {
  BottleMachineStatus,
  PayoutRecord,
  RecyclingLog,
  RecyclingMaterialId,
} from '../types/modules.ts';
import { calculateRecyclingReward } from '../utils/moduleLogic.ts';
import { NepalBottleMap } from './NepalBottleMap.tsx';
import { RedeemPayoutModal } from './RedeemPayoutModal.tsx';

const RECYCLE_KEY = 'innovate-nepal-recycling';

interface StoredRecycling {
  coins: number;
  logs: RecyclingLog[];
  payouts: PayoutRecord[];
}

function loadRecyclingState(): StoredRecycling {
  try {
    const raw = window.localStorage.getItem(RECYCLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredRecycling>;
      if (typeof parsed.coins === 'number' && Array.isArray(parsed.logs)) {
        return {
          coins: parsed.coins,
          logs: parsed.logs,
          payouts: Array.isArray(parsed.payouts) ? parsed.payouts : [],
        };
      }
    }
  } catch {
    // Fallback to initial seed balance.
  }
  return {
    coins: 45,
    logs: [
      {
        id: 'rc-1',
        materialId: 'pet_bottle',
        quantity: 6,
        coinsEarned: 30,
        loggedAt: 'Today, 10:15 AM',
      },
      {
        id: 'rc-2',
        materialId: 'aluminum_can',
        quantity: 2,
        coinsEarned: 12,
        loggedAt: 'Yesterday',
      },
    ],
    payouts: [],
  };
}

function getMachineBadge(status: BottleMachineStatus): { label: string; className: string } {
  if (status === 'online') {
    return { label: 'Online', className: 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]' };
  }
  if (status === 'almost_full') {
    return { label: 'Almost Full', className: 'bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B]' };
  }
  return { label: 'Maintenance', className: 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]' };
}

interface WasteRecyclingViewProps {
  darkMode?: boolean;
  userPhone?: string;
}

export function WasteRecyclingView({
  darkMode = false,
  userPhone = '9841234567',
}: WasteRecyclingViewProps) {
  const [state, setState] = useState<StoredRecycling>(loadRecyclingState);
  const [selectedMachineId, setSelectedMachineId] = useState<string>(BOTTLE_MACHINES[0].id);
  const [showRedeemModal, setShowRedeemModal] = useState(false);

  const [materialId, setMaterialId] = useState<RecyclingMaterialId>('pet_bottle');
  const [quantity, setQuantity] = useState(5);
  const [redeemMessage, setRedeemMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(RECYCLE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors.
    }
  }, [state]);

  const selectedMachine =
    BOTTLE_MACHINES.find((m) => m.id === selectedMachineId) ?? BOTTLE_MACHINES[0];
  const machineBadge = getMachineBadge(selectedMachine.status);

  const preview = calculateRecyclingReward(materialId, quantity);
  const selectedMat =
    RECYCLING_MATERIALS.find((m) => m.id === materialId) ?? RECYCLING_MATERIALS[0];

  function handleLogDrop(e: FormEvent) {
    e.preventDefault();
    if (preview.coins <= 0) return;

    const entry: RecyclingLog = {
      id: `rc-${Date.now()}`,
      materialId,
      quantity: Math.floor(quantity),
      coinsEarned: preview.coins,
      loggedAt: 'Just now',
    };

    setState((prev) => ({
      ...prev,
      coins: prev.coins + preview.coins,
      logs: [entry, ...prev.logs],
    }));
    setRedeemMessage(`Added +${preview.coins} eco-coins to your balance.`);
  }

  function handleRedeem(title: string, cost: number) {
    if (state.coins < cost) return;
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
    }));
    setRedeemMessage(`Demo voucher unlocked for "${title}" (-${cost} coins).`);
  }

  function handlePayoutComplete(record: PayoutRecord) {
    setState((prev) => ({
      ...prev,
      payouts: [record, ...prev.payouts],
    }));
    setRedeemMessage(
      `Demo payout ${record.id}: NPR ${record.amountNpr} sent to ${record.providerLabel} (${record.maskedAccount}).`,
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
            Waste &amp; Recycling · Bottle-to-Coin &amp; NPR Payout
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Bottle machines, QR scan &amp; rewards
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
            Find reverse-vending machines across Nepal, scan the QR code with OTP verification, deposit bottles, and redeem NPR via eSewa, Khalti, or online banking.
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl px-5 py-3 flex items-center gap-3 shrink-0">
          <Coins className="w-6 h-6 text-[#D97706] dark:text-[#F59E0B]" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
              Wallet balance
            </p>
            <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
              {state.coins} <span className="text-sm font-medium">coins</span>
            </p>
          </div>
        </div>
      </div>

      {redeemMessage && (
        <p
          role="status"
          className="text-sm font-semibold bg-[#CCFBF1] dark:bg-[#134E4A] border border-[#0F766E] text-[#0F172A] dark:text-[#F0FDFA] rounded-lg px-4 py-2.5"
        >
          {redeemMessage}
        </p>
      )}

      {/* Full Nepal Bottle Machine Map + Selected Machine Redeem Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <NepalBottleMap
            machines={BOTTLE_MACHINES}
            selectedId={selectedMachineId}
            darkMode={darkMode}
            onSelectMachine={setSelectedMachineId}
          />
        </div>

        <aside className="xl:col-span-4 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-mono font-semibold text-[#1E40AF] dark:text-[#93C5FD]">
                {selectedMachine.code}
                {selectedMachine.isHomeHub ? ' · My Location' : ''}
              </p>
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                {selectedMachine.name}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectedMachine.address}</span>
              </p>
            </div>
            <span className={`px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ${machineBadge.className}`}>
              {machineBadge.label}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
              <span>Bin capacity</span>
              <span className="font-mono">{selectedMachine.capacityPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${selectedMachine.capacityPct}%`,
                  backgroundColor:
                    selectedMachine.capacityPct >= 90
                      ? '#64748B'
                      : selectedMachine.capacityPct >= 75
                        ? '#D97706'
                        : '#0F766E',
                }}
              />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Today</dt>
              <dd className="text-lg font-bold font-mono text-[#0F172A] dark:text-[#F8FAFC]">
                {selectedMachine.bottlesToday} <span className="text-xs font-normal">items</span>
              </dd>
            </div>
            <div className="bg-[#F8FAFC] dark:bg-[#1E293B]/60 rounded-lg p-3 border border-[#E2E8F0] dark:border-[#334155]">
              <dt className="text-xs text-[#64748B] dark:text-[#94A3B8]">Top rate</dt>
              <dd className="text-lg font-bold font-mono text-[#0F766E] dark:text-[#2DD4BF]">
                NPR 8 <span className="text-xs font-normal">/ glass</span>
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={selectedMachine.status === 'maintenance'}
            onClick={() => setShowRedeemModal(true)}
            className="w-full min-h-[50px] px-4 rounded-xl bg-[#1E40AF] hover:bg-[#1D4ED8] disabled:bg-[#94A3B8] disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {selectedMachine.status === 'maintenance'
                ? 'Machine Under Maintenance'
                : 'Scan QR & Redeem NPR'}
            </span>
          </button>

          <p className="text-[11px] text-center text-[#64748B] dark:text-[#94A3B8] -mt-2">
            Camera QR · OTP · Bottles · eSewa, Khalti &amp; Banks
          </p>
        </aside>
      </div>

      {/* Quick machine selector chips for easy mobile access */}
      <div className="flex flex-wrap gap-2">
        {BOTTLE_MACHINES.map((m) => {
          const active = m.id === selectedMachineId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMachineId(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                  : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
              }`}
            >
              {m.isHomeHub ? 'Butwal (My Location)' : m.city} · {m.code}
            </button>
          );
        })}
      </div>

      {/* Attached national density reference map */}
      <figure className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-4 space-y-2.5">
        <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase tracking-wider">
            National bottle-machine density map
          </span>
          <span className="text-[#475569] dark:text-[#94A3B8]">
            Green dots mark active recycling zones across all 7 provinces (Butwal pinned as My Location)
          </span>
        </figcaption>
        <div className="overflow-hidden rounded-lg border border-[#334155] bg-[#0B1120]">
          <img
            src="/assets/aistudio/image_07ce963f.png"
            alt="Nepal national bottle-machine coverage map showing dense green dots centered around Butwal, Lumbini, Madhesh, Koshi, Bagmati, and Sudurpashchim"
            className="w-full h-auto block object-cover"
          />
        </div>
      </figure>

      {/* Payout history (shown once user redeems NPR) */}
      {state.payouts.length > 0 && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-3">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <span>NPR payout history (demo)</span>
          </h2>
          <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
            {state.payouts.map((pay) => (
              <li key={pay.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {pay.providerLabel} · {pay.maskedAccount}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {pay.id} · {pay.machineCode} · {pay.totalBottles} items · {pay.redeemedAt}
                  </p>
                </div>
                <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                  NPR {pay.amountNpr}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Existing Bottle-to-coin logger + Rewards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleLogDrop}
          className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Recycle className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF]" aria-hidden="true" />
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Log a recycling drop
            </h2>
          </div>

          <div>
            <label
              htmlFor="rc-material"
              className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
            >
              Material type
            </label>
            <select
              id="rc-material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value as RecyclingMaterialId)}
              className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
            >
              {RECYCLING_MATERIALS.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.label} (+{mat.coinsPerUnit} coins / {mat.unit === 'kg' ? 'kg' : 'item'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="rc-qty"
              className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
            >
              Quantity ({selectedMat.unit})
            </label>
            <input
              id="rc-qty"
              type="number"
              min={1}
              max={200}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm font-mono text-[#0F172A] dark:text-[#F8FAFC]"
            />
          </div>

          <div className="bg-[#F0FDFA] dark:bg-[#134E4A]/40 border border-[#0F766E] rounded-lg p-3.5 flex items-center justify-between gap-2 text-sm">
            <div>
              <p className="font-bold text-[#0F172A] dark:text-[#F0FDFA]">
                Estimated reward: +{preview.coins} coins
              </p>
              <p className="text-xs text-[#334155] dark:text-[#CCFBF1] flex items-center gap-1 mt-0.5">
                <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Est. {preview.co2Kg} kg CO₂ avoided</span>
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] px-4 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>Add coins to wallet</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
              <span>Available rewards</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REWARD_OFFERS.map((offer) => {
                const canAfford = state.coins >= offer.cost;
                return (
                  <div
                    key={offer.id}
                    className="border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-4 flex flex-col justify-between gap-3 bg-[#F8FAFC] dark:bg-[#1E293B]/40"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        {offer.partner}
                      </p>
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                        {offer.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleRedeem(offer.title, offer.cost)}
                      className={`h-9 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                        canAfford
                          ? 'bg-[#1E40AF] text-white hover:bg-[#1D4ED8]'
                          : 'bg-[#E2E8F0] dark:bg-[#334155] text-[#64748B] dark:text-[#94A3B8] cursor-not-allowed'
                      }`}
                    >
                      Redeem ({offer.cost})
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Recent recycling history
            </h2>
            <ul className="divide-y divide-[#E2E8F0] dark:divide-[#1E293B]">
              {state.logs.map((log) => {
                const mat = RECYCLING_MATERIALS.find((m) => m.id === log.materialId);
                return (
                  <li key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {log.quantity} {mat?.unit ?? 'items'} · {mat?.label ?? log.materialId}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{log.loggedAt}</p>
                    </div>
                    <span className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF] whitespace-nowrap">
                      +{log.coinsEarned} coins
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      {showRedeemModal && (
        <RedeemPayoutModal
          machine={selectedMachine}
          userPhone={userPhone}
          existingPayoutCount={state.payouts.length}
          onClose={() => setShowRedeemModal(false)}
          onComplete={handlePayoutComplete}
        />
      )}
    </div>
  );
}
