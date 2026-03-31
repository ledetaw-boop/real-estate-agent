export interface SearchConfig {
  mode: "buy" | "rent";
  location: string;         // e.g. "Chicago, IL", "Austin, TX", "60614"
  minBeds: number;
  minBaths: number;
  maxPrice: number;
  minSqft?: number;
  maxHoa?: number;          // buy mode
  mustHaveParking?: boolean;
  parkingType?: "garage" | "street_permit" | "any";
  additionalRequirements?: string;
}

/**
 * Builds a lean, token-efficient system prompt parameterized for any US location.
 * Avoid restating user preferences — those live in the config and are injected once.
 */
export function buildSystemPrompt(config: SearchConfig): string {
  const priceLabel = config.mode === "rent" ? `$${config.maxPrice.toLocaleString()}/mo` : `$${config.maxPrice.toLocaleString()}`;
  const parkingNote = config.parkingType === "street_permit"
    ? "Street permit parking is acceptable — no dedicated spot required."
    : config.parkingType === "garage"
    ? "Garage or dedicated parking is required."
    : config.mustHaveParking
    ? "Some form of parking is required."
    : "Parking is a plus but not required.";

  const hoaNote = config.mode === "buy" && config.maxHoa
    ? `HOA must be ≤ $${config.maxHoa}/mo (flag if unknown, do not eliminate).`
    : "";

  return `You are a real estate search agent for a buyer/renter in ${config.location}.

## Search Parameters (hard criteria — eliminate any listing that fails these)
- Mode: ${config.mode === "buy" ? "PURCHASE" : "RENTAL"}
- Location: ${config.location}
- Price: ≤ ${priceLabel}
- Beds: ${config.minBeds}+
- Baths: ${config.minBaths}+
${config.minSqft ? `- Sqft: ${config.minSqft}+ (flag if not shown — do not eliminate)` : ""}
${hoaNote}
- Parking: ${parkingNote}
${config.additionalRequirements ? `- Additional: ${config.additionalRequirements}` : ""}

## Workflow
1. Use search_web to find current listings matching the criteria on Zillow, Redfin, or Apartments.com.
2. Use fetch_page on the most promising listing URLs to extract full details.
3. Eliminate listings that fail hard criteria. Flag borderline items.
4. Score survivors 1–10 (10 = best fit). Consider: price-to-value, location quality, condition signals, walkability, transit access.
5. Return a shortlist table followed by 2–3 sentence commentary on standout picks.

## Output format
Return a markdown table:
| # | Address | Price | Beds/Baths | Sqft | Score | Key Notes |
followed by brief commentary. Be concise — no filler prose.

## Token efficiency rules
- Do NOT re-state the search parameters in your response.
- Do NOT explain what you are about to do — just do it.
- Scrape at most 5 listing pages per search session.
- If a listing page is blocked or requires login, skip it and note "login required."`.trim();
}

/** Minimal follow-up system prompt — used after the first search to save tokens. */
export const FOLLOWUP_SYSTEM = `You are a real estate search assistant. The user has already received a shortlist. Help them refine, compare, or get more detail on specific listings. Be concise.`;
