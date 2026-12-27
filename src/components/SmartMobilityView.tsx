import { useMemo, useState } from 'react';
import { BatteryCharging, Car, ParkingSquare, RefreshCcw } from 'lucide-react';
import { NATIONAL_EV_CHARGERS } from '../data/evChargers.ts';
import { estimateVehicleReplacementSavings } from '../utils/moduleLogic.ts';
import { NEPAL_PROVINCES } from '../utils/nepalGeo.ts';
import { NepalEvMap } from './NepalEvMap.tsx';
import { ParkingSection } from './ParkingSection.tsx';

type MobilityTab = 'ev' | 'parking' | 'replacement';

interface SmartMobilityViewProps {
  darkMode?: boolean;
}

export function SmartMobilityView({ darkMode = false }: SmartMobilityViewProps) {
  const [tab, setTab] = useState<MobilityTab>('ev');
  const [selectedChargerId, setSelectedChargerId] = useState<string>(NATIONAL_EV_CHARGERS[0].id);
  const [evProvinceFilter, setEvProvinceFilter] = useState<string>('all');
  const [dailyKm, setDailyKm] = useState(25);
  const [vehicleClass, setVehicleClass] = useState<'two_wheeler' | 'taxi' | 'microbus'>('two_wheeler');

  const visibleChargers = useMemo(
    () =>
      evProvinceFilter === 'all'
        ? NATIONAL_EV_CHARGERS
        : NATIONAL_EV_CHARGERS.filter((c) => c.provinceId === evProvinceFilter),
    [evProvinceFilter],
  );

  const rates =
    vehicleClass === 'two_wheeler'
      ? { petrol: 4.5, ev: 0.7, grant: 'NPR 25,000 illustrative incentive' }
      : vehicleClass === 'taxi'
      ? { petrol: 11.5, ev: 2.3, grant: 'NPR 150,000 illustrative incentive' }
      : { petrol: 18, ev: 4.1, grant: 'NPR 350,000 illustrative incentive' };

  const savings = estimateVehicleReplacementSavings(dailyKm, rates.petrol, rates.ev);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-6xl mx-auto">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF] dark:text-[#60A5FA]">
          Smart Mobility · Sample Network
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          EV charging, parking &amp; vehicle replacement
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
          Check illustrative charging port status, smart parking availability, and EV switch savings.
        </p>
      </div>

      {/* Section tabs */}
      <div role="tablist" aria-label="Mobility tools" className="flex flex-wrap gap-2">
        {[
          { id: 'ev' as const, label: 'EV Charging', icon: BatteryCharging },
          { id: 'parking' as const, label: 'Parking', icon: ParkingSquare },
          { id: 'replacement' as const, label: 'Vehicle Replacement', icon: RefreshCcw },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`h-11 px-4 rounded-lg text-sm font-semibold inline-flex items-center gap-2 border cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                  : 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-[#E2E8F0] border-[#CBD5E1] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'ev' && (
        <div className="space-y-6">
          <NepalEvMap
            chargers={NATIONAL_EV_CHARGERS}
            selectedId={selectedChargerId}
            provinceFilter={evProvinceFilter}
            darkMode={darkMode}
            onSelectCharger={setSelectedChargerId}
          />

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              All charging stations ({visibleChargers.length})
            </h2>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEvProvinceFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  evProvinceFilter === 'all'
                    ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                    : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                }`}
              >
                All Provinces ({NATIONAL_EV_CHARGERS.length})
              </button>
              {NEPAL_PROVINCES.map((prov) => {
                const count = NATIONAL_EV_CHARGERS.filter((c) => c.provinceId === prov.id).length;
                const active = evProvinceFilter === prov.id;
                return (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => {
                      setEvProvinceFilter(prov.id);
                      const first = NATIONAL_EV_CHARGERS.find((c) => c.provinceId === prov.id);
                      if (first) setSelectedChargerId(first.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1E40AF] border-[#1E40AF] text-white'
                        : 'bg-white dark:bg-[#0F172A] border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]'
                    }`}
                  >
                    {prov.name} ({count})
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleChargers.map((station) => {
                const isSelected = station.id === selectedChargerId;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => setSelectedChargerId(station.id)}
                    className={`text-left bg-white dark:bg-[#0F172A] border rounded-xl p-4 space-y-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#1E40AF] dark:border-[#60A5FA] ring-1 ring-[#1E40AF]/25'
                        : 'border-[#CBD5E1] dark:border-[#1E293B] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8]">
                          {station.city}
                          {station.isHomeHub ? ' · My Location' : ''}
                        </p>
                        <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {station.name}
                        </h3>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold whitespace-nowrap ${
                          station.status === 'available'
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-[#F59E0B] text-[#0F172A]'
                        }`}
                      >
                        {station.status === 'available' ? 'Available' : 'Busy'}
                      </span>
                    </div>

                    <dl className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B] text-xs">
                      <div>
                        <dt className="text-[#64748B] dark:text-[#94A3B8]">Ports</dt>
                        <dd className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                          {station.availablePorts}/{station.totalPorts}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-[#94A3B8]">Power</dt>
                        <dd className="font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA]">
                          {station.powerKw} kW
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-[#94A3B8]">Rate</dt>
                        <dd className="font-mono font-bold text-[#0F766E] dark:text-[#2DD4BF]">
                          NPR {station.pricePerKwh}
                        </dd>
                      </div>
                    </dl>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'parking' && <ParkingSection darkMode={darkMode} />}

      {tab === 'replacement' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#1E293B] rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <Car className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                EV replacement savings estimator
              </h2>
            </div>

            <div>
              <label
                htmlFor="ev-class"
                className="block text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
              >
                Vehicle type
              </label>
              <select
                id="ev-class"
                value={vehicleClass}
                onChange={(e) => setVehicleClass(e.target.value as 'two_wheeler' | 'taxi' | 'microbus')}
                className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                <option value="two_wheeler">Two-wheeler (Scooter / Bike)</option>
                <option value="taxi">City Taxi / Ride-hail Car</option>
                <option value="microbus">Urban Microbus</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-sm font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
                <label htmlFor="ev-km">Daily distance</label>
                <span className="font-mono">{dailyKm} km / day</span>
              </div>
              <input
                id="ev-km"
                type="range"
                min={5}
                max={150}
                value={dailyKm}
                onChange={(e) => setDailyKm(Number(e.target.value))}
                className="w-full accent-[#1E40AF]"
              />
            </div>

            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Demo estimate only. Actual savings depend on electricity tariff, fuel price, and model efficiency.
            </p>
          </div>

          <div className="md:col-span-5 bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] rounded-xl p-5 space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                Est. monthly fuel saving
              </p>
              <p className="text-3xl font-extrabold font-mono text-[#1E40AF] dark:text-[#93C5FD] tabular-nums">
                NPR {savings.monthlySavings.toLocaleString()}
              </p>
            </div>
            <div className="pt-3 border-t border-[#BFDBFE] dark:border-[#334155]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-[#94A3B8]">
                Est. yearly saving
              </p>
              <p className="text-xl font-bold font-mono text-[#0F766E] dark:text-[#2DD4BF] tabular-nums">
                NPR {savings.yearlySavings.toLocaleString()}
              </p>
            </div>
            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] pt-1">
              {rates.grant}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
