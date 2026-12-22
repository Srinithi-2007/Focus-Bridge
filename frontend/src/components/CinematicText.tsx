'use client';

import React, { useEffect, useRef } from 'react';

interface MaskedWordRevealProps {
  text?: string;
  lines?: string[];
  as?: 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  baseDelayMs?: number;
  staggerMs?: number;
  accentLastLineClassName?: string;
}

export function MaskedWordReveal({
  text,
  lines,
  as: Tag = 'h2',
  className = '',
  baseDelayMs = 80,
  staggerMs = 55,
  accentLastLineClassName,
}: MaskedWordRevealProps) {
  const lineList = lines ?? (text ? [text] : []);
  let wordCounter = 0;

  return (
    <Tag className={className}>
      {lineList.map((line, lineIdx) => {
        const words = line.trim().split(/\s+/).filter(Boolean);
        const isLastLine = lineIdx === lineList.length - 1;
        const lineClass = isLastLine && accentLastLineClassName ? accentLastLineClassName : '';

        return (
          <React.Fragment key={`${lineIdx}-${line}`}>
            <span className={lineClass}>
              {words.map((word, wordIdx) => {
                const delay = baseDelayMs + wordCounter * staggerMs;
                wordCounter += 1;
                return (
                  <React.Fragment key={`${lineIdx}-${wordIdx}-${word}`}>
                    <span className="fb-word-clip">
                      <span className="fb-word-inner" style={{ transitionDelay: `${delay}ms` }}>
                        {word}
                      </span>
                    </span>
                    {wordIdx < words.length - 1 ? ' ' : ''}
                  </React.Fragment>
                );
              })}
            </span>
            {lineIdx < lineList.length - 1 && <br />}
          </React.Fragment>
        );
      })}
    </Tag>
  );
}

export function EyebrowReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  return (
    <span className={`fb-eyebrow inline-block ${className}`} style={{ transitionDelay: `${delayMs}ms` }}>
      {children}
    </span>
  );
}

export function BlurSharpText({
  children,
  as: Tag = 'p',
  className = '',
  delayMs = 340,
}: {
  children: React.ReactNode;
  as?: 'p' | 'div' | 'span';
  className?: string;
  delayMs?: number;
}) {
  return (
    <Tag className={`fb-blur-reveal ${className}`} style={{ transitionDelay: `${delayMs}ms` }}>
      {children}
    </Tag>
  );
}

// Single shared passive scroll watcher to handle instant jumps (e.g. jump-to-top)
// where IntersectionObserver remains non-intersecting without firing an entry change.
const resetCheckers = new Set<() => void>();
let sharedScrollBound = false;
let sharedScrollRaf: number | null = null;

function runSharedResetCheck() {
  sharedScrollRaf = null;
  resetCheckers.forEach((fn) => fn());
}

function onSharedScroll() {
  if (sharedScrollRaf === null) {
    sharedScrollRaf = requestAnimationFrame(runSharedResetCheck);
  }
}

function subscribeResetCheck(fn: () => void): () => void {
  resetCheckers.add(fn);
  if (!sharedScrollBound && typeof window !== 'undefined') {
    sharedScrollBound = true;
    window.addEventListener('scroll', onSharedScroll, { passive: true });
  }
  return () => {
    resetCheckers.delete(fn);
    if (resetCheckers.size === 0 && sharedScrollBound && typeof window !== 'undefined') {
      sharedScrollBound = false;
      window.removeEventListener('scroll', onSharedScroll);
      if (sharedScrollRaf !== null) {
        cancelAnimationFrame(sharedScrollRaf);
        sharedScrollRaf = null;
      }
    }
  };
}

/**
 * Triggers progressive CSS choreography via `data-revealed="true"` when >=16% of
 * the section enters the viewport, with reverse-scroll reset only once the section
 * exits cleanly below the viewport (prevents replaying on tiny micro-scrolls).
 */
export function ScrollRevealSection({
  id,
  className = '',
  children,
  immediate = false,
  ariaLabelledBy,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
  immediate?: boolean;
  ariaLabelledBy?: string;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (immediate || prefersReduced) {
      el.setAttribute('data-revealed', 'true');
      return;
    }

    // Reveal immediately if already substantially in view on initial mount (e.g. deep hash jump)
    const initialRect = el.getBoundingClientRect();
    if (initialRect.top < window.innerHeight * 0.85 && initialRect.bottom > 0) {
      requestAnimationFrame(() => el.setAttribute('data-revealed', 'true'));
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.16) {
            el.setAttribute('data-revealed', 'true');
          } else if (!entry.isIntersecting && entry.boundingClientRect.top > window.innerHeight * 0.94) {
            el.setAttribute('data-revealed', 'false');
          }
        }
      },
      {
        threshold: [0, 0.16, 0.3],
        rootMargin: '0px 0px -6% 0px',
      }
    );

    observer.observe(el);

    const unsubscribeReset = subscribeResetCheck(() => {
      if (el.getAttribute('data-revealed') !== 'true') return;
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.96) {
        el.setAttribute('data-revealed', 'false');
      }
    });

    return () => {
      observer.disconnect();
      unsubscribeReset();
    };
  }, [immediate]);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={ariaLabelledBy}
      data-revealed={immediate ? 'true' : 'false'}
      className={className}
    >
      {children}
    </section>
  );
}
