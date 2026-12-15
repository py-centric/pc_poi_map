import type { Coordinates } from './types.ts';
import { calculateDistance } from './distance.ts';

export interface LiveRouteProgress {
  remainingDistanceKm: number;
  remainingMinutes: number;
  progressPercent: number;
  hasArrived: boolean;
  isLiveTracking: boolean;
}

/**
 * Computes remaining distance, estimated travel time, and completion progress
 * (0-100%) by projecting the user's current position onto the route polyline.
 * Pure and deterministic: no network, no SDK globals.
 */
export function computeLiveRouteProgress(
  currentPos: Coordinates,
  destination: Coordinates,
  path: Coordinates[],
  baselineTotalKm: number,
  baselineTotalMinutes: number,
  isLiveTracking: boolean
): LiveRouteProgress {
  const directToDestKm = calculateDistance(currentPos, destination);
  if (directToDestKm <= 0.075) {
    return {
      remainingDistanceKm: 0,
      remainingMinutes: 0,
      progressPercent: 100,
      hasArrived: true,
      isLiveTracking,
    };
  }

  let remainingRatio = 1;
  if (path.length >= 2) {
    remainingRatio = remainingRatioFromPath(currentPos, path);
  } else if (baselineTotalKm > 0.05) {
    remainingRatio = Math.max(0, Math.min(1, directToDestKm / baselineTotalKm));
  }

  const safeTotalKm = Math.max(baselineTotalKm, 0.1);
  const safeTotalMinutes = Math.max(baselineTotalMinutes, 1);
  const remainingDistanceKm = Math.max(0.05, safeTotalKm * remainingRatio);
  const remainingMinutes = Math.max(1, Math.round(safeTotalMinutes * remainingRatio));
  const progressPercent = Math.max(0, Math.min(99, Math.round((1 - remainingRatio) * 100)));

  return {
    remainingDistanceKm,
    remainingMinutes,
    progressPercent,
    hasArrived: false,
    isLiveTracking,
  };
}

function remainingRatioFromPath(currentPos: Coordinates, path: Coordinates[]): number {
  let closestIdx = 0;
  let minPointDist = Infinity;
  for (let i = 0; i < path.length; i++) {
    const d = calculateDistance(currentPos, path[i]!);
    if (d < minPointDist) {
      minPointDist = d;
      closestIdx = i;
    }
  }

  let totalPathKm = 0;
  let remainingPathKm = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const segKm = calculateDistance(path[i]!, path[i + 1]!);
    totalPathKm += segKm;
    if (i >= closestIdx) remainingPathKm += segKm;
  }

  if (totalPathKm <= 0.05) return 1;
  const offRoutePenaltyKm = minPointDist > 0.15 ? minPointDist : 0;
  const effectiveRemaining = remainingPathKm + offRoutePenaltyKm;
  return Math.max(0, Math.min(1, effectiveRemaining / totalPathKm));
}
