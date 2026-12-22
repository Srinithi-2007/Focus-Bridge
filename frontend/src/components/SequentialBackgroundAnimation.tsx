'use client';

import React, { useEffect, useRef, useState } from 'react';
import { clamp01, progressToFrame } from '@/lib/landingScroll';

export interface SequentialBackgroundAnimationProps {
  totalFrames?: number;
  progressRef?: React.MutableRefObject<number>;
  /** Parent can call drawTriggerRef.current?.() on scroll to wake the RAF loop with zero React re-renders. */
  drawTriggerRef?: React.MutableRefObject<(() => void) | null>;
  interpolateSubframes?: boolean;
  className?: string;
}

export default function SequentialBackgroundAnimation({
  totalFrames = 39,
  progressRef,
  drawTriggerRef,
  interpolateSubframes = true,
  className = 'absolute inset-0 w-full h-full pointer-events-none overflow-hidden',
}: SequentialBackgroundAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | undefined)[]>([]);
  const displayedFrameRef = useRef<number>(0);
  const lastDrawnSignatureRef = useRef<string>('');
  const rafIdRef = useRef<number | null>(null);
  const [firstFrameLoaded, setFirstFrameLoaded] = useState<boolean>(false);

  useEffect(() => {
    const safeTotalFrames = Math.max(1, Math.floor(totalFrames));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let unmounted = false;
    displayedFrameRef.current = progressToFrame(progressRef?.current ?? 0, safeTotalFrames);
    lastDrawnSignatureRef.current = '';
    imagesRef.current = new Array(safeTotalFrames);

    const findNearestReadyImage = (targetIndex: number): { img: HTMLImageElement; index: number } | null => {
      const clamped = Math.max(0, Math.min(safeTotalFrames - 1, targetIndex));
      const direct = imagesRef.current[clamped];
      if (direct?.complete && direct.naturalWidth > 0) {
        return { img: direct, index: clamped };
      }
      for (let offset = 1; offset < safeTotalFrames; offset++) {
        const back = clamped - offset;
        if (back >= 0) {
          const bImg = imagesRef.current[back];
          if (bImg?.complete && bImg.naturalWidth > 0) return { img: bImg, index: back };
        }
        const fwd = clamped + offset;
        if (fwd < safeTotalFrames) {
          const fImg = imagesRef.current[fwd];
          if (fImg?.complete && fImg.naturalWidth > 0) return { img: fImg, index: fwd };
        }
      }
      return null;
    };

    const drawSingleImage = (img: HTMLImageElement, alpha = 1.0) => {
      if (!canvas || !ctx || !img.complete || img.naturalWidth === 0) return;

      const cw = canvas.width;
      const ch = canvas.height;
      if (cw === 0 || ch === 0) return;

      const iw = img.naturalWidth || 1920;
      const ih = img.naturalHeight || 1080;

      const canvasRatio = cw / ch;
      const imageRatio = iw / ih;

      let renderW: number;
      let renderH: number;
      let offsetX: number;
      let offsetY: number;

      if (canvasRatio > imageRatio) {
        renderW = cw;
        renderH = cw / imageRatio;
        offsetX = 0;
        offsetY = (ch - renderH) / 2;
      } else {
        renderH = ch;
        renderW = ch * imageRatio;
        offsetX = (cw - renderW) / 2;
        offsetY = 0;
      }

      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, Math.round(offsetX), Math.round(offsetY), Math.round(renderW), Math.round(renderH));
    };

    const renderFrame = (exactFrame: number, force = false) => {
      const clampedFrame = Math.max(0, Math.min(safeTotalFrames - 1, exactFrame));
      const baseIndex = Math.floor(clampedFrame);
      const nextIndex = Math.min(safeTotalFrames - 1, baseIndex + 1);
      const frac = clampedFrame - baseIndex;

      const baseReady = findNearestReadyImage(baseIndex);
      if (!baseReady) return;

      const nextImg = imagesRef.current[nextIndex];
      const canBlend =
        interpolateSubframes &&
        !prefersReducedMotion &&
        nextIndex !== baseIndex &&
        frac > 0.02 &&
        frac < 0.98 &&
        baseReady.index === baseIndex &&
        Boolean(nextImg?.complete && nextImg.naturalWidth > 0);

      const sig = canBlend
        ? `${baseReady.index}:${nextIndex}:${Math.round(frac * 100)}:${canvas.width}x${canvas.height}`
        : `${baseReady.index}:${canvas.width}x${canvas.height}`;

      if (!force && sig === lastDrawnSignatureRef.current) return;
      lastDrawnSignatureRef.current = sig;

      drawSingleImage(baseReady.img, 1.0);
      if (canBlend && nextImg) {
        drawSingleImage(nextImg, frac);
      }
      ctx.globalAlpha = 1.0;
    };

    const updateCanvasSize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      renderFrame(displayedFrameRef.current, true);
    };

    // Scroll-synchronized RAF convergence loop: time-delta smoothing idles at 0% CPU when scroll stops.
    let lastTickMs = 0;
    const tick = (now: number) => {
      rafIdRef.current = null;
      if (unmounted) return;

      if (prefersReducedMotion || safeTotalFrames === 1) {
        displayedFrameRef.current = 0;
        renderFrame(0);
        return;
      }

      const dt = lastTickMs > 0 ? Math.min(0.05, Math.max(0.008, (now - lastTickMs) / 1000)) : 1 / 60;
      lastTickMs = now;

      const targetFrame = progressToFrame(clamp01(progressRef?.current ?? 0), safeTotalFrames);
      const current = displayedFrameRef.current;
      const diff = targetFrame - current;

      if (Math.abs(diff) <= 0.015) {
        lastTickMs = 0;
        displayedFrameRef.current = targetFrame;
        renderFrame(targetFrame);
        return; // Converged — stop RAF until scroll or frame load wakes it
      }

      const alpha = 1 - Math.exp(-16 * dt);
      const next = current + diff * alpha;
      displayedFrameRef.current = next;
      renderFrame(next);

      rafIdRef.current = requestAnimationFrame(tick);
    };

    const wakeRender = () => {
      if (unmounted) return;
      if (rafIdRef.current === null) {
        lastTickMs = 0;
        rafIdRef.current = requestAnimationFrame(tick);
      }
    };

    if (drawTriggerRef) {
      drawTriggerRef.current = wakeRender;
    }

    // Priority 1: Load Frame 0 immediately so garden entrance renders without delay
    const img0 = new Image();
    img0.fetchPriority = 'high';
    img0.src = '/animation/frame_000.jpg';
    img0.onload = () => {
      if (unmounted) return;
      imagesRef.current[0] = img0;
      setFirstFrameLoaded(true);
      updateCanvasSize();
      wakeRender();
    };

    // Priority 2: Progressive batched preload of frames 1..38 (key milestones first)
    if (!prefersReducedMotion && safeTotalFrames > 1) {
      const prioritized: number[] = [];
      const milestones = [1, 2, 3, 4, 8, 12, 16, 19, 24, 28, 33, 38];
      const seen = new Set<number>([0]);
      for (const m of milestones) {
        if (m < safeTotalFrames && !seen.has(m)) {
          seen.add(m);
          prioritized.push(m);
        }
      }
      for (let i = 1; i < safeTotalFrames; i++) {
        if (!seen.has(i)) {
          seen.add(i);
          prioritized.push(i);
        }
      }

      let cursor = 0;
      const CONCURRENCY = 4;
      const loadNextBatch = () => {
        if (unmounted) return;
        const idx = prioritized[cursor++];
        if (idx === undefined) return;
        const img = new Image();
        const frameNum = String(idx).padStart(3, '0');
        img.src = `/animation/frame_${frameNum}.jpg`;
        const finish = () => {
          if (unmounted) return;
          if (img.complete && img.naturalWidth > 0) {
            imagesRef.current[idx] = img;
            const currentTarget = Math.round(
              progressToFrame(clamp01(progressRef?.current ?? 0), safeTotalFrames)
            );
            if (Math.abs(idx - currentTarget) <= 1) {
              lastDrawnSignatureRef.current = '';
              wakeRender();
            }
          }
          loadNextBatch();
        };
        img.onload = finish;
        img.onerror = finish;
      };

      for (let w = 0; w < CONCURRENCY; w++) {
        loadNextBatch();
      }
    }

    // Fallback passive scroll listener if used standalone without drawTriggerRef
    const onFallbackScroll = () => {
      if (!drawTriggerRef) wakeRender();
    };
    window.addEventListener('resize', updateCanvasSize);
    window.addEventListener('scroll', onFallbackScroll, { passive: true });
    updateCanvasSize();

    return () => {
      unmounted = true;
      if (drawTriggerRef) drawTriggerRef.current = null;
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('scroll', onFallbackScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [totalFrames, progressRef, drawTriggerRef, interpolateSubframes]);

  return (
    <div className={className} aria-hidden="true">
      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-opacity duration-500 ${
          firstFrameLoaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
