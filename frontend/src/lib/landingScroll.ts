export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes normalized stage opacity (0..1) and horizontal offset multiplier (-1..1)
 * for a scroll-driven storytelling segment.
 * When fadeInStart === fadeInEnd (e.g. 0 -> 0 for the initial entrance), starts at opacity 1.
 */
export interface StageWindow {
  fadeInStart: number;
  fadeInEnd: number;
  fadeOutStart: number;
  fadeOutEnd: number;
}

export interface StageVisualState {
  opacity: number;
  /** Progress along active window: -1 before entering, 0 when centered, +1 after leaving */
  shift: number;
  active: boolean;
}

export const STORY_STAGES: Record<'entrance' | 'entering' | 'journey' | 'pillars' | 'horizon', StageWindow> = {
  entrance: { fadeInStart: 0, fadeInEnd: 0, fadeOutStart: 0.08, fadeOutEnd: 0.16 },
  entering: { fadeInStart: 0.13, fadeInEnd: 0.21, fadeOutStart: 0.31, fadeOutEnd: 0.39 },
  journey: { fadeInStart: 0.36, fadeInEnd: 0.44, fadeOutStart: 0.54, fadeOutEnd: 0.62 },
  pillars: { fadeInStart: 0.59, fadeInEnd: 0.67, fadeOutStart: 0.79, fadeOutEnd: 0.87 },
  horizon: { fadeInStart: 0.84, fadeInEnd: 0.91, fadeOutStart: 1.0, fadeOutEnd: 1.0 },
};

export function evaluateStage(progress: number, win: StageWindow): StageVisualState {
  const p = clamp01(progress);
  const enter = win.fadeInEnd > win.fadeInStart ? smoothstep(win.fadeInStart, win.fadeInEnd, p) : 1;
  const exit = win.fadeOutEnd > win.fadeOutStart ? 1 - smoothstep(win.fadeOutStart, win.fadeOutEnd, p) : 1;
  const opacity = clamp01(Math.min(enter, exit));
  const shift = (1 - enter) * -1 + (1 - exit) * 1;
  return {
    opacity,
    shift,
    active: opacity > 0.05,
  };
}

/**
 * Maps normalized scroll progress (0..1) to continuous frame index (0 .. totalFrames - 1).
 */
export function progressToFrame(progress: number, totalFrames: number): number {
  const safeTotal = Math.max(1, Math.floor(totalFrames));
  return clamp01(progress) * (safeTotal - 1);
}
