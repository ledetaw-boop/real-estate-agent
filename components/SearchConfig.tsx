"use client";
import { SearchConfig } from "@/lib/prompts";

interface Props {
  config: SearchConfig;
  onChange: (c: SearchConfig) => void;
  disabled?: boolean;
}

export default function SearchConfigPanel({ config, onChange, disabled }: Props) {
  const set = <K extends keyof SearchConfig>(key: K, value: SearchConfig[K]) =>
    onChange({ ...config, [key]: value });

  return (
    <aside className="w-72 shrink-0 bg-white border-r border-gray-200 flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand-500 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
          </div>
          <span className="font-semibold text-gray-900">RealSearch</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">AI-powered real estate search</p>
      </div>

      <div className="flex-1 px-4 py-4 space-y-5">

        {/* Mode */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Mode</label>
          <div className="grid grid-cols-2 gap-1 bg-gray-100 p-1 rounded-lg">
            {(["buy", "rent"] as const).map((m) => (
              <button
                key={m}
                disabled={disabled}
                onClick={() => set("mode", m)}
                className={`py-1.5 rounded-md text-sm font-medium transition-all ${
                  config.mode === m
                    ? "bg-white text-brand-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {m === "buy" ? "🏠 Buy" : "🔑 Rent"}
              </button>
            ))}
          </div>
        </div>

        {/* Location */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Location</label>
          <input
            type="text"
            disabled={disabled}
            value={config.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="City, State or ZIP (e.g. 60610)"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
          />
        </div>

        {/* Price */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
            Max Price {config.mode === "rent" ? "($/mo)" : "($)"}
          </label>
          <input
            type="number"
            disabled={disabled}
            value={config.maxPrice}
            onChange={(e) => set("maxPrice", Number(e.target.value))}
            step={config.mode === "rent" ? 100 : 10000}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
          />
        </div>

        {/* Beds / Baths */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Min Beds</label>
            <select
              disabled={disabled}
              value={config.minBeds}
              onChange={(e) => set("minBeds", Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
            >
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Min Baths</label>
            <select
              disabled={disabled}
              value={config.minBaths}
              onChange={(e) => set("minBaths", Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
            >
              {[1, 1.5, 2, 2.5, 3].map((n) => <option key={n} value={n}>{n}+</option>)}
            </select>
          </div>
        </div>

        {/* Min Sqft */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Min Sq Ft (optional)</label>
          <input
            type="number"
            disabled={disabled}
            value={config.minSqft ?? ""}
            onChange={(e) => set("minSqft", e.target.value ? Number(e.target.value) : undefined)}
            placeholder="e.g. 900"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
          />
        </div>

        {/* Parking */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Parking</label>
          <select
            disabled={disabled}
            value={config.parkingType ?? "any"}
            onChange={(e) => set("parkingType", e.target.value as SearchConfig["parkingType"])}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
          >
            <option value="any">Any / None required</option>
            <option value="street_permit">Street permit OK</option>
            <option value="garage">Garage / dedicated required</option>
          </select>
        </div>

        {/* HOA (buy only) */}
        {config.mode === "buy" && (
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Max HOA ($/mo)</label>
            <input
              type="number"
              disabled={disabled}
              value={config.maxHoa ?? ""}
              onChange={(e) => set("maxHoa", e.target.value ? Number(e.target.value) : undefined)}
              placeholder="e.g. 400"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
            />
          </div>
        )}

        {/* Additional */}
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Additional Requirements</label>
          <textarea
            disabled={disabled}
            rows={3}
            value={config.additionalRequirements ?? ""}
            onChange={(e) => set("additionalRequirements", e.target.value || undefined)}
            placeholder="e.g. in-unit laundry, no pets restriction, near transit..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none disabled:opacity-50"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100">
        <p className="text-[11px] text-gray-400 text-center">
          Powered by Claude · Data via web search
        </p>
      </div>
    </aside>
  );
}
