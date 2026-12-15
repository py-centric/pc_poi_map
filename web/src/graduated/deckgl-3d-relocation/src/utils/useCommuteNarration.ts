import { useCallback, useEffect, useRef, useState } from 'react';
import type { CandidateHome, BuyerPreferences } from '../types.ts';
import type { RelocationAdvisorPort } from '../ports/relocationAdvisorPort.ts';
import type { TrafficLevel } from './commuteTraffic.ts';

/**
 * Provider-agnostic commute impact narration lifecycle: auto-generates and
 * auto-plays a sovereign audio briefing through RelocationAdvisorPort (or the
 * app's own narration endpoint), with mute/playback controls and caching.
 * Zero vendor SDK coupling.
 */

interface NarrationResult {
  script: string;
  audio?: string;
}

export interface CommuteNarrationArgs {
  isOpen: boolean;
  home: CandidateHome;
  preferences: BuyerPreferences;
  trafficLevel: TrafficLevel;
  advisorPort?: Pick<RelocationAdvisorPort, 'narrateCommuteImpact'>;
}

export interface CommuteNarrationState {
  narrationScript: string | null;
  isNarrationLoading: boolean;
  isPlayingAudio: boolean;
  isMuted: boolean;
  autoplayBlocked: boolean;
  narrationError: string | null;
  hasAudio: boolean;
  togglePlayback: () => void;
  toggleMute: () => void;
}

export function useCommuteNarration({
  isOpen,
  home,
  preferences,
  trafficLevel,
  advisorPort,
}: CommuteNarrationArgs): CommuteNarrationState {
  const [narrationScript, setNarrationScript] = useState<string | null>(null);
  const [isNarrationLoading, setIsNarrationLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [narrationError, setNarrationError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const narrationCacheRef = useRef<Map<string, NarrationResult>>(new Map());
  const latestAudioUrlRef = useRef<string | null>(null);

  const stopAudio = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore audio cleanup errors
      }
      audioRef.current = null;
    }
    setIsPlayingAudio(false);
    setAutoplayBlocked(false);
  }, []);

  const playAudioUrl = useCallback(async (audioUrl: string, allowAutoplayWarning = true) => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        // ignore audio cleanup errors
      }
    }
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = () => {
      setIsPlayingAudio(false);
      if (audioRef.current === audio) audioRef.current = null;
    };
    audio.onerror = () => {
      setIsPlayingAudio(false);
      if (audioRef.current === audio) audioRef.current = null;
    };
    try {
      await audio.play();
      setIsPlayingAudio(true);
      setAutoplayBlocked(false);
    } catch {
      setIsPlayingAudio(false);
      if (allowAutoplayWarning) setAutoplayBlocked(true);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAudio();
      setIsNarrationLoading(false);
      return;
    }
    let isCancelled = false;
    stopAudio();
    setNarrationError(null);

    const cacheKey = `${home.id}|${preferences.currentHome.neighborhood}|${preferences.partner1Work.name}|${preferences.partner2Work.name}|${home.dualCommute.comparisonVsCurrentMins}`;
    const cached = narrationCacheRef.current.get(cacheKey);
    if (cached) {
      setNarrationScript(cached.script);
      latestAudioUrlRef.current = cached.audio ?? null;
      setIsNarrationLoading(false);
      if (!isMuted && cached.audio) playAudioUrl(cached.audio, true);
      return;
    }

    setNarrationScript(null);
    latestAudioUrlRef.current = null;
    setIsNarrationLoading(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const narrationPromise: Promise<NarrationResult> = advisorPort
      ? advisorPort
          .narrateCommuteImpact({
            homeTitle: home.title,
            neighborhood: home.neighborhood,
            currentNeighborhood: preferences.currentHome.neighborhood || preferences.currentHome.address,
            combinedAverageMins: home.dualCommute.combinedAverageMins,
            comparisonVsCurrentMins: home.dualCommute.comparisonVsCurrentMins,
            savingsSummary: home.dualCommute.savingsSummary,
            trafficLevel,
          })
          .then((res) => ({
            script: res.script,
            audio: res.speech ? `data:${res.speech.mimeType};base64,${res.speech.audioBase64}` : undefined,
          }))
      : fetch('/api/relocation/commute-narration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            homeTitle: home.title,
            neighborhood: home.neighborhood,
            currentNeighborhood: preferences.currentHome.neighborhood || preferences.currentHome.address,
            partner1: {
              workplaceName: preferences.partner1Work.name,
              durationMins: home.dualCommute.partner1.durationMins,
              distanceKm: Number(home.dualCommute.partner1.distanceKm.toFixed(1)),
              mode: home.dualCommute.partner1.mode,
              rushHourEstimateMins: home.dualCommute.partner1.rushHourEstimateMins,
            },
            partner2: {
              workplaceName: preferences.partner2Work.name,
              durationMins: home.dualCommute.partner2.durationMins,
              distanceKm: Number(home.dualCommute.partner2.distanceKm.toFixed(1)),
              mode: home.dualCommute.partner2.mode,
              rushHourEstimateMins: home.dualCommute.partner2.rushHourEstimateMins,
            },
            combinedAverageMins: home.dualCommute.combinedAverageMins,
            comparisonVsCurrentMins: home.dualCommute.comparisonVsCurrentMins,
            savingsSummary: home.dualCommute.savingsSummary,
            trafficLevel,
          }),
        }).then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || `Narration service error (${res.status})`);
          return data as NarrationResult;
        });

    narrationPromise
      .then((data) => {
        if (isCancelled) return;
        if (data.script && data.audio) {
          narrationCacheRef.current.set(cacheKey, data);
          setNarrationScript(data.script);
          latestAudioUrlRef.current = data.audio;
          if (!isMuted) playAudioUrl(data.audio, true);
        } else if (data.script) {
          setNarrationScript(data.script);
        } else {
          throw new Error('Commute narration audio unavailable.');
        }
      })
      .catch((err: unknown) => {
        const name = (err as { name?: string })?.name;
        if (name === 'AbortError' || isCancelled) return;
        setNarrationError((err as Error)?.message || 'Unable to generate commute audio narration.');
      })
      .finally(() => {
        if (!isCancelled) setIsNarrationLoading(false);
      });

    return () => {
      isCancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, home.id, trafficLevel, isMuted, stopAudio, playAudioUrl]);

  useEffect(() => stopAudio, [stopAudio]);

  const togglePlayback = useCallback(() => {
    if (isPlayingAudio) {
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {
          // ignore audio cleanup errors
        }
        audioRef.current = null;
      }
      setIsPlayingAudio(false);
      return;
    }
    if (latestAudioUrlRef.current) {
      setIsMuted(false);
      playAudioUrl(latestAudioUrlRef.current, false);
    }
  }, [isPlayingAudio, playAudioUrl]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next && audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        } catch {
          // ignore audio cleanup errors
        }
        audioRef.current = null;
        setIsPlayingAudio(false);
      }
      return next;
    });
  }, []);

  return {
    narrationScript,
    isNarrationLoading,
    isPlayingAudio,
    isMuted,
    autoplayBlocked,
    narrationError,
    hasAudio: latestAudioUrlRef.current !== null,
    togglePlayback,
    toggleMute,
  };
}
