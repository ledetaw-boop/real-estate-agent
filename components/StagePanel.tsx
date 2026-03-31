"use client";
import { StageId, STAGES } from "@/lib/stages";
import { SearchConfig } from "@/lib/prompts";

interface Props {
  stage: StageId;
  config: SearchConfig;
  onChange: (c: SearchConfig) => void;
  disabled?: boolean;
}

export default function StagePanel({ stage, config, onChange, disabled }: Props) {
  const set = <K extends keyof SearchConfig>(key: K, value: SearchConfig[K]) =>
    onChange({ ...config, [key]: value });

  const stageInfo = STAGES.find((s) => s.id === stage)!;

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-gray-100 flex flex-col overflow-y-auto">
      {/* Stage info header */}
      <div className="px-4 pt-5 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-6 h-6 rounded-full bg-navy-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {stage}
          </span>
          <span className="font-semibold text-gray-900 text-sm">{stageInfo.label}</span>
        </div>
        <p className="text-xs text-gray-400 leading-relaxed">{stageInfo.description}</p>
      </div>

      <div className="flex-1 px-4 py-4 space-y-4">

        {/* Stage 1: Search config */}
        {stage === 1 && (
          <>
            {/* Mode */}
            <div>
              <label className="field-label">Mode</label>
              <div className="grid grid-cols-2 gap-1 bg-gray-100 p-1 rounded-lg">
                {(["buy", "rent"] as const).map((m) => (
                  <button
                    key={m}
                    disabled={disabled}
                    onClick={() => set("mode", m)}
                    className={`py-1.5 rounded-md text-xs font-medium transition-all ${
                      config.mode === m
                        ? "bg-white text-navy-700 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {m === "buy" ? "Buy" : "Rent"}
                  </button>
                ))}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="field-label">Location</label>
              <input
                type="text"
                disabled={disabled}
                value={config.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="City, State or ZIP"
                className="field-input"
              />
            </div>

            {/* Price */}
            <div>
              <label className="field-label">
                Max {config.mode === "rent" ? "Rent ($/mo)" : "Price ($)"}
              </label>
              <input
                type="number"
                disabled={disabled}
                value={config.maxPrice}
                onChange={(e) => set("maxPrice", Number(e.target.value))}
                step={config.mode === "rent" ? 100 : 10000}
                className="field-input"
              />
            </div>

            {/* Beds / Baths */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="field-label">Min Beds</label>
                <select
                  disabled={disabled}
                  value={config.minBeds}
                  onChange={(e) => set("minBeds", Number(e.target.value))}
                  className="field-input"
                >
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
                </select>
              </div>
              <div>
                <label className="field-label">Min Baths</label>
                <select
                  disabled={disabled}
                  value={config.minBaths}
                  onChange={(e) => set("minBaths", Number(e.target.value))}
                  className="field-input"
                >
                  {[1, 1.5, 2, 2.5, 3].map((n) => <option key={n} value={n}>{n}+</option>)}
                </select>
              </div>
            </div>

            {/* Sqft */}
            <div>
              <label className="field-label">Min Sq Ft <span className="text-gray-400 font-normal">(optional)</span></label>
              <input
                type="number"
                disabled={disabled}
                value={config.minSqft ?? ""}
                onChange={(e) => set("minSqft", e.target.value ? Number(e.target.value) : undefined)}
                placeholder="e.g. 900"
                className="field-input"
              />
            </div>

            {/* Parking */}
            <div>
              <label className="field-label">Parking</label>
              <select
                disabled={disabled}
                value={config.parkingType ?? "any"}
                onChange={(e) => set("parkingType", e.target.value as SearchConfig["parkingType"])}
                className="field-input"
              >
                <option value="any">Any / not required</option>
                <option value="street_permit">Street permit OK</option>
                <option value="garage">Garage required</option>
              </select>
            </div>

            {/* HOA (buy only) */}
            {config.mode === "buy" && (
              <div>
                <label className="field-label">Max HOA <span className="text-gray-400 font-normal">($/mo)</span></label>
                <input
                  type="number"
                  disabled={disabled}
                  value={config.maxHoa ?? ""}
                  onChange={(e) => set("maxHoa", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 400"
                  className="field-input"
                />
              </div>
            )}

            {/* Additional */}
            <div>
              <label className="field-label">Additional Requirements</label>
              <textarea
                disabled={disabled}
                rows={3}
                value={config.additionalRequirements ?? ""}
                onChange={(e) => set("additionalRequirements", e.target.value || undefined)}
                placeholder="e.g. in-unit laundry, pet-friendly, near transit…"
                className="field-input resize-none"
              />
            </div>
          </>
        )}

        {/* Stage 2: Research context */}
        {stage === 2 && (
          <div className="space-y-3">
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
              <p className="text-xs font-medium text-amber-800 mb-1">How to use</p>
              <p className="text-xs text-amber-700 leading-relaxed">
                Paste your shortlisted addresses from Stage 1, or share a specific listing URL for deep research.
              </p>
            </div>
            <div>
              <label className="field-label">Location</label>
              <input
                type="text"
                disabled
                value={config.location || "Set in Stage 1"}
                className="field-input bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="field-label">Mode</label>
              <input
                type="text"
                disabled
                value={config.mode === "buy" ? "Purchase" : "Rental"}
                className="field-input bg-gray-50 text-gray-500"
              />
            </div>
            <div className="rounded-lg bg-blue-50 border border-blue-100 p-3">
              <p className="text-xs font-medium text-blue-800 mb-2">This stage researches:</p>
              <ul className="text-xs text-blue-700 space-y-1">
                <li>• Full listing details & price history</li>
                <li>• Tax records & ownership history</li>
                <li>• Walk Score & transit access</li>
                <li>• Comparable sales or rentals</li>
                <li>• Layout & livability assessment</li>
              </ul>
            </div>
          </div>
        )}

        {/* Stage 3: Designer context */}
        {stage === 3 && (
          <div className="space-y-3">
            <div className="rounded-lg bg-purple-50 border border-purple-100 p-3">
              <p className="text-xs font-medium text-purple-800 mb-1">Upload listing photos</p>
              <p className="text-xs text-purple-700 leading-relaxed">
                Save photos from the listing (screenshot or download), then attach them using the camera icon in the chat. The designer will analyze layout, light, condition, and renovation potential.
              </p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs font-medium text-gray-700 mb-2">Designer analyzes:</p>
              <ul className="text-xs text-gray-600 space-y-1">
                <li>• Space efficiency & ceiling height</li>
                <li>• Natural light & unit position</li>
                <li>• Kitchen & bathroom condition</li>
                <li>• Original character worth preserving</li>
                <li>• Renovation potential rating (1–5)</li>
                <li>• Estimated design budget range</li>
              </ul>
            </div>
          </div>
        )}

        {/* Stage 4: Inspector context */}
        {stage === 4 && (
          <div className="space-y-3">
            <div className="rounded-lg bg-red-50 border border-red-100 p-3">
              <p className="text-xs font-medium text-red-800 mb-1">Paste your inspection report</p>
              <p className="text-xs text-red-700 leading-relaxed">
                Copy and paste the text of your inspection report into the chat. Or describe specific findings from a unit walkthrough.
              </p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs font-medium text-gray-700 mb-2">Inspector + Contractor:</p>
              <ul className="text-xs text-gray-600 space-y-1">
                <li>• Categorizes findings by severity</li>
                <li>• Estimates repair costs with local rates</li>
                <li>• Flags financing & insurance triggers</li>
                <li>• Identifies hidden scope risks</li>
                <li>• Recommends time-sensitive specialists</li>
              </ul>
            </div>
          </div>
        )}

        {/* Stage 5: Appraisal context */}
        {stage === 5 && (
          <div className="space-y-3">
            <div className="rounded-lg bg-green-50 border border-green-100 p-3">
              <p className="text-xs font-medium text-green-800 mb-1">Dual appraisal analysis</p>
              <p className="text-xs text-green-700 leading-relaxed">
                Share the property address and list price. The agent will run live comps and produce two independent valuations.
              </p>
            </div>
            <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
              <p className="text-xs font-medium text-gray-700 mb-2">Two perspectives:</p>
              <ul className="text-xs text-gray-600 space-y-1">
                <li>• <span className="font-medium">Buyer's appraisal</span> — adjusted comps, appreciation outlook, honest pricing assessment</li>
                <li>• <span className="font-medium">Lender simulation</span> — conservative valuation, appraisal gap risk, financing flags</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100">
        <p className="text-[10px] text-gray-400 text-center leading-relaxed">
          Buyer advocate only · No negotiation suggestions
        </p>
      </div>
    </aside>
  );
}
