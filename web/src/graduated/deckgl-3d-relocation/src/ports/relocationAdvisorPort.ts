import type { BuyerPreferences, CandidateHome, ClimateResiliencyProfile } from '../types.ts';

export interface NeighborhoodGuideRequest {
  neighborhood: string;
  cityName: string;
  address?: string;
  lat?: number;
  lng?: number;
  vibeLabel?: string;
  vibeDescription?: string;
  forceRefresh?: boolean;
}

export interface NeighborhoodGuideResponse {
  headline: string;
  overview: string;
  bestFor: string[];
  dailyRhythm: string;
  localTips: string[];
  walkabilitySummary: string;
}

export interface NeighborhoodSafetyRequest {
  neighborhood: string;
  cityName: string;
  address?: string;
  lat: number;
  lng: number;
  forceRefresh?: boolean;
}

export interface NeighborhoodSafetyResponse {
  safetyScore: number;
  tier: 'High Safety' | 'Moderate Safety' | 'Urban Caution';
  summary: string;
  highlights: string[];
  sources: Array<{ title: string; uri: string }>;
}

export interface CommunitySentimentRequest {
  neighborhood: string;
  cityName: string;
  address?: string;
  vibeLabel?: string;
  forceRefresh?: boolean;
}

export interface CommunitySentimentResponse {
  overallTone: 'Positive' | 'Balanced' | 'Mixed';
  pros: string[];
  cons: string[];
  residentQuote: string;
}

export interface CommuteNarrationRequest {
  homeTitle: string;
  neighborhood: string;
  currentNeighborhood: string;
  combinedAverageMins: number;
  comparisonVsCurrentMins: number;
  savingsSummary: string;
  trafficLevel?: string;
}

export interface AskALocalMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AskALocalRequest {
  home: CandidateHome;
  preferences?: BuyerPreferences;
  messages: AskALocalMessage[];
}

export interface SpeechSynthesisResult {
  audioBase64: string;
  mimeType: string;
  transcript: string;
}

/**
 * Provider-agnostic AI relocation advisor port replacing vendor-coupled SDK calls.
 * Can be backed by sovereign local models (e.g. Qwen2.5 + Kokoro ONNX) or cloud LLMs.
 */
export interface RelocationAdvisorPort {
  generateNeighborhoodGuide(
    req: NeighborhoodGuideRequest
  ): Promise<NeighborhoodGuideResponse>;

  assessNeighborhoodSafety(
    req: NeighborhoodSafetyRequest
  ): Promise<NeighborhoodSafetyResponse>;

  summarizeCommunitySentiment(
    req: CommunitySentimentRequest
  ): Promise<CommunitySentimentResponse>;

  assessClimateResilience?(
    home: CandidateHome
  ): Promise<ClimateResiliencyProfile>;

  narrateCommuteImpact(
    req: CommuteNarrationRequest
  ): Promise<{ script: string; speech?: SpeechSynthesisResult }>;

  narrateRealtorTourSummary(
    candidate: CandidateHome,
    buyerContext?: string
  ): Promise<{ script: string; speech?: SpeechSynthesisResult }>;

  askALocal(req: AskALocalRequest): Promise<{ reply: string }>;
}
