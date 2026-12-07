import type {
  BusinessTypeId,
  LocalNewsResponse,
  OptimizedRouteResult,
  PetStop,
} from '../types.ts';

export interface LocalOperationsNewsRequest {
  city: string;
  industryType: BusinessTypeId;
  industryName: string;
  newsTopic: string;
  focusInstruction?: string;
}

export interface DispatchNarrativeRequest {
  city: string;
  industryName: string;
  routeResult: OptimizedRouteResult;
  stops: PetStop[];
}

export interface DispatchNarrativeResponse {
  headline: string;
  driverSummary: string;
  efficiencyHighlights: string[];
  weatherAndTerrainNotes: string[];
}

/**
 * Provider-agnostic AI narrative & operations intelligence port for fleet routing.
 * Replaces direct Google GenAI SDK calls so dispatchers can bind sovereign LLMs
 * (e.g. Qwen2.5-Coder / Llama / SearXNG grounded feeds).
 */
export interface RouteNarrativePort {
  fetchLocalOperationsNews(
    req: LocalOperationsNewsRequest
  ): Promise<LocalNewsResponse>;

  generateDispatchBrief(
    req: DispatchNarrativeRequest
  ): Promise<DispatchNarrativeResponse>;
}
