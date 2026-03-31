export type StageId = 1 | 2 | 3 | 4 | 5;

export interface Stage {
  id: StageId;
  label: string;
  shortLabel: string;
  description: string;
  model: "haiku" | "sonnet";
  requiresPhotos?: boolean;
  requiresDocument?: boolean;
  toolRounds: number;
  suggestions: string[];
}

export const STAGES: Stage[] = [
  {
    id: 1,
    label: "Listing Scout",
    shortLabel: "Scout",
    description: "Find and score listings matching your criteria",
    model: "haiku",
    toolRounds: 12,
    suggestions: [
      "Find me 2BR/2BA homes for sale under $500K",
      "Search rentals under $2,500/mo near downtown",
      "Show me condos with parking and in-unit laundry",
      "Find townhomes with a yard, 3+ beds",
    ],
  },
  {
    id: 2,
    label: "Deep Research",
    shortLabel: "Research",
    description: "Tax records, comps, transit, and layout assessment",
    model: "sonnet",
    toolRounds: 14,
    suggestions: [
      "Research the top 3 listings from my shortlist",
      "Pull tax records and comps for 123 Main St",
      "Run full research on the two-flat I saved",
      "Compare the two finalists side by side",
    ],
  },
  {
    id: 3,
    label: "Interior Analysis",
    shortLabel: "Designer",
    description: "Layout, light, condition, and renovation potential from photos",
    model: "sonnet",
    requiresPhotos: true,
    toolRounds: 4,
    suggestions: [
      "Analyze the layout and livability of these photos",
      "What's the renovation potential here?",
      "Are there any character assets worth preserving?",
      "Give me an honest assessment of this kitchen",
    ],
  },
  {
    id: 4,
    label: "Inspection Analysis",
    shortLabel: "Inspector",
    description: "Categorize findings, estimate repair costs, flag risks",
    model: "sonnet",
    requiresDocument: true,
    toolRounds: 10,
    suggestions: [
      "Analyze this inspection report",
      "What are the most critical findings?",
      "Estimate total repair costs for all major items",
      "Are any findings deal-breakers for financing?",
    ],
  },
  {
    id: 5,
    label: "Appraisal",
    shortLabel: "Appraisal",
    description: "Buyer valuation + lender simulation with comps and risk flags",
    model: "sonnet",
    toolRounds: 12,
    suggestions: [
      "Run a full appraisal on this property",
      "Is the list price supported by comps?",
      "What's the appraisal gap risk at this price?",
      "How would a bank's appraiser view this property?",
    ],
  },
];

export function getStage(id: StageId): Stage {
  return STAGES.find((s) => s.id === id)!;
}

export const MODEL_IDS = {
  haiku: "claude-haiku-4-5-20251001",
  sonnet: "claude-sonnet-4-5",
} as const;
