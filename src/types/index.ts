export type CompetitorCategory = "Direct" | "Indirect" | "Emerging";
export type FeatureStatus = "Yes" | "No" | "Partial";
export type AIProviderId = "gemini" | "anthropic" | "openai";
export type LLMProvider = "auto" | "consensus" | AIProviderId;

export interface ProviderPerspective {
  provider: AIProviderId;
  label: string;
  modelUsed: string;
  cpm_user_total: number;
  white_space_opportunity: string;
  biggest_threat: string;
  top_3_moves: StrategicMove[];
  battlecards: Battlecard[];
}

export interface ProvidersAvailabilityResponse {
  gemini: boolean;
  anthropic: boolean;
  openai: boolean;
  anyConfigured: boolean;
}

export interface LLMConfigOverride {
  provider?: LLMProvider;
  model?: string;
  baseUrl?: string;
  apiKey?: string;
}

export interface DiscoveredModel {
  id: string;
  name: string;
  provider: "anthropic" | "openai" | "gemini";
  available: boolean;
  supportsJsonFormat?: boolean;
  reason?: string | null;
}

export interface ProviderStatusResponse {
  configuredProviders: {
    gateway: boolean;
    anthropic: boolean;
    openai: boolean;
    gemini: boolean;
  };
  gatewayHost: string | null;
  defaultProvider: LLMProvider;
  defaultModel: string;
  models: DiscoveredModel[];
}

export interface CompetitorProfile {
  name: string;
  url: string;
  category: CompetitorCategory;
  target_icp: string;
  positioning: string;
  pricing_model: string;
  strengths: string[];
  weaknesses: string[];
  winning_angle: string;
}

export interface ComparisonFeature {
  feature: string;
  category: string;
  description: string;
  user_product: FeatureStatus;
  competitors: Record<string, FeatureStatus>; // Keyed by competitor name
  notes?: string;
}

export interface ComparisonMatrix {
  features: ComparisonFeature[]; // At least 8 key tech features
}

export interface CPMFactor {
  factor: string;
  weight: number; // e.g. 0.20, sum of all 6 weights = 1.00
  user_score: number; // 1 to 4 (1 = Major Weakness, 2 = Minor Weakness, 3 = Minor Strength, 4 = Major Strength)
  user_weighted_score: number;
  competitor_scores: Record<
    string,
    {
      rating: number; // 1 to 4
      weighted_score: number;
    }
  >;
  rationale: string;
}

export interface CPMScorecard {
  factors: CPMFactor[]; // Exactly 6 Key Success Factors
  totals: {
    user_total: number;
    competitor_totals: Record<string, number>; // Keyed by competitor name
  };
  winner: string;
  insights: string;
}

export interface Battlecard {
  competitor_name: string;
  competitor_url: string;
  trap_question: string; // Question to guide prospect to competitor's blind spot
  landmine_question: string; // Question planting doubt about competitor limits/pricing
  proof_point: string; // Quantifiable case study angle or metric
  objection_script: string; // Turn-by-turn counter script
  quick_pitch: string; // 1-sentence elevator killshot
  when_we_win: string[];
  when_they_win: string[];
}

export interface StrategicMove {
  title: string;
  impact: "High" | "Medium";
  action: string;
}

export interface PositioningPoint {
  name: string;
  price_score: number; // 1-10 (10 = most affordable/accessible)
  innovation_score: number; // 1-10 (10 = most feature-rich/innovative)
  is_user: boolean;
}

export interface BlueOceanFactor {
  factor: string;
  user_score: number; // 1-10
  competitor_scores: Record<string, number>; // Keyed by competitor name, 1-10
}

export interface StrategicInsights {
  white_space_opportunity: string;
  top_3_moves: StrategicMove[];
  biggest_threat: string;
}

export interface SWOTAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface PortersForceItem {
  score: number; // 1-10
  explanation: string;
}

export interface PortersFiveForces {
  rivalry: PortersForceItem;
  new_entrants: PortersForceItem;
  buyer_power: PortersForceItem;
  supplier_power: PortersForceItem;
  substitutes: PortersForceItem;
}

export interface VisualAnalytics {
  positioning_map: PositioningPoint[];
  blue_ocean_curve: BlueOceanFactor[];
  strategic_insights: StrategicInsights;
}

export interface UserProductProfile {
  name: string;
  url: string;
  positioning: string;
  target_icp: string;
  key_differentiators: string[];
}

export interface AnalysisResponse {
  id: string;
  analyzed_at: string;
  share_slug?: string;
  share_url?: string;
  mode?: "consensus" | "single";
  provider_used?: AIProviderId | string;
  providers_used?: string[];
  model_used?: string;
  fallback_triggered?: boolean;
  consensus_confidence?: number;
  consensus_notice?: string;
  provider_breakdown?: Record<string, ProviderPerspective>;
  user_product: UserProductProfile;
  competitors: CompetitorProfile[];
  comparison_matrix: ComparisonMatrix;
  cpm_scores: CPMScorecard;
  battlecards: Battlecard[];
  visual_analytics?: VisualAnalytics;
  swot?: SWOTAnalysis;
  porters_five_forces?: PortersFiveForces;
  executive_summary: string;
  strategic_recommendations: string[];
}

export interface WatchedCompetitor {
  id?: string;
  user_id?: string | null;
  url: string;
  last_content_hash: string | null;
  last_snapshot?: string | null;
  last_change_summary: string | null;
  last_checked_at: string | null;
  alert_email?: string | null;
  created_at?: string;
}

export interface AnalysisRequest {
  userUrl: string;
  userDescription?: string;
  competitorUrls: string[];
  provider?: LLMProvider;
  llmConfig?: LLMConfigOverride;
}

export interface ScrapedPageResult {
  url: string;
  cleanUrl: string;
  domain: string;
  title?: string;
  content: string;
  success: boolean;
  error?: string;
}

export interface SavedReportMeta {
  id: string;
  timestamp: string;
  userUrl: string;
  userProductName: string;
  competitorNames: string[];
}
