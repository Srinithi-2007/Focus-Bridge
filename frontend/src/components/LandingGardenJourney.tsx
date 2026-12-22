'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import SequentialBackgroundAnimation from '@/components/SequentialBackgroundAnimation';
import {
  BlurSharpText,
  EyebrowReveal,
  MaskedWordReveal,
  ScrollRevealSection,
} from '@/components/CinematicText';
import { clamp01, evaluateStage, smoothstep, STORY_STAGES } from '@/lib/landingScroll';

const navLinks = [
  {
    id: 'philosophy',
    label: 'Our Philosophy',
    href: '/about',
    isHash: false,
    description: 'Discover the thinking and approach behind FocusBridge.',
  },
  {
    id: 'pillars',
    label: 'Pillars',
    href: '#pillars',
    isHash: true,
    description: 'Explore the three principles that guide personal growth.',
  },
  {
    id: 'journey',
    label: 'How It Works',
    href: '#journey',
    isHash: true,
    description: 'Understand the 4-stage journey from setup to meaningful progress.',
  },
  {
    id: 'workspaces',
    label: 'Workspaces',
    href: '#workspaces',
    isHash: true,
    description: 'Explore how leaders, coaches, and students use FocusBridge.',
  },
];

const pillars = [
  {
    key: 'structure',
    label: 'Structure',
    icon: '🌱',
    title: 'Rooted Foundations',
    subtitle: 'Consistent Habits & Guidance',
    body: 'Build strong learning habits, develop essential study skills, and create a steady foundation that supports your growth from day one.',
    badge: 'Structure',
  },
  {
    key: 'clarity',
    label: 'Clarity',
    icon: '✨',
    title: 'Emergent Clarity',
    subtitle: 'Organized Goals & Planning',
    body: 'Understand what matters most to you, organize scattered thoughts into clear steps, and find a calmer direction toward your goals.',
    badge: 'Clarity',
  },
  {
    key: 'growth',
    label: 'Growth',
    icon: '🦋',
    title: 'Flourishing Mastery',
    subtitle: 'Steady Progress & Confidence',
    body: 'Keep practicing week by week, learn from your progress and coach feedback, and gradually grow more confident in what you do.',
    badge: 'Growth',
  },
];

const coachingStages = [
  {
    step: '01',
    title: 'Establish Your Sanctuary',
    subtitle: 'Organization Setup',
    body: 'Administrators create their institution workspace, organize tracks and cohorts, and send secure invitation links to coaches and students.',
  },
  {
    step: '02',
    title: 'Cultivate Partnerships',
    subtitle: 'Coach & Student Pairing',
    body: 'Approved coaches are paired with students and cohort groups so every learner starts with dedicated guidance and a clear community.',
  },
  {
    step: '03',
    title: 'Nurture Daily Focus',
    subtitle: 'Planning & Execution',
    body: 'Coaches publish clear tasks, while students break work into manageable steps and approve focused study blocks onto their calendar.',
  },
  {
    step: '04',
    title: 'Celebrate Transformation',
    subtitle: 'Feedback & Reviews',
    body: 'Coaches share thoughtful feedback and progress reviews, helping students track completed milestones and build lasting independence.',
  },
];

const roleSanctuaries = [
  {
    role: 'Institutional Leaders',
    badge: 'Administrator Role',
    tagline: 'Set Up & Oversee Your Program',
    intendedFor: 'School, college, and coaching organization administrators.',
    responsibilities:
      'Create the organization workspace, invite and approve coaches, pair students with coaches, and organize cohorts and programs.',
    capabilities:
      'Access the Admin Console to track enrollment, caseload allocations, organization-wide progress metrics, and CSV reports.',
    primaryHref: '/register',
    primaryLabel: 'Register Organization',
    secondaryHref: '/login',
    secondaryLabel: 'Already set up? Sign in',
  },
  {
    role: 'Executive Coaches',
    badge: 'Coach Role',
    tagline: 'Mentor & Support Assigned Students',
    intendedFor: 'Approved mentors and coaches working directly with allocated students.',
    responsibilities:
      'Guide assigned students, publish structured tasks, answer questions, and author human-written progress reviews.',
    capabilities:
      'Use the Coach Workspace to view student profiles, keep private coaching notes, manage cohort discussions, schedule group activities, and exchange Direct Line messages.',
    primaryHref: '/login',
    primaryLabel: 'Sign In as Coach',
    helperNote: 'Coaches join through an administrator invitation link and account approval.',
  },
  {
    role: 'Independent Students',
    badge: 'Student Role',
    tagline: 'Plan Daily Work & Track Progress',
    intendedFor: 'School and college students building stronger focus, planning, and study habits.',
    responsibilities:
      'Review assigned tasks, break large projects into steps, approve weekly focus blocks, submit deliverables, and reflect on feedback.',
    capabilities:
      'Use the Student Portal for task planning, the study planning assistant, your weekly calendar, cohort discussions, progress summaries, and 1-on-1 Direct Line chat.',
    primaryHref: '/login',
    primaryLabel: 'Sign In as Student',
    helperNote: 'Students activate their account using the invitation link from their organization.',
  },
];

const timelineStops = [
  { label: 'Entrance', target: 0.0 },
  { label: 'Garden', target: 0.25 },
  { label: 'Clarity', target: 0.48 },
  { label: 'Pillars', target: 0.72 },
  { label: 'Horizon', target: 0.96 },
];

export default function LandingGardenJourney() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<number>(0);
  const drawTriggerRef = useRef<(() => void) | null>(null);

  // Direct DOM refs for zero React re-renders on scroll
  const stage1Ref = useRef<HTMLDivElement | null>(null);
  const stage2Ref = useRef<HTMLDivElement | null>(null);
  const stage3Ref = useRef<HTMLDivElement | null>(null);
  const stage4Ref = useRef<HTMLDivElement | null>(null);
  const stage5Ref = useRef<HTMLDivElement | null>(null);
  const pillarItemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMqChange);

    if (mq.matches) {
      return () => mq.removeEventListener('change', onMqChange);
    }

    let stageRafId: number | null = null;

    const applyStageStyle = (
      el: HTMLDivElement | null,
      opacity: number,
      translateX: number,
      translateY: number
    ) => {
      if (!el) return;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(${translateX.toFixed(1)}px, ${translateY.toFixed(1)}px, 0)`;

      // Drive stage-level cinematic word & blur reveals cleanly in lockstep with scroll
      const currentRevealed = el.getAttribute('data-revealed') === 'true';
      if (opacity > 0.2 && !currentRevealed) {
        el.setAttribute('data-revealed', 'true');
      } else if (opacity <= 0.02 && currentRevealed) {
        el.setAttribute('data-revealed', 'false');
      }

      if (opacity > 0.08) {
        el.style.pointerEvents = 'auto';
        el.removeAttribute('aria-hidden');
      } else {
        el.style.pointerEvents = 'none';
        el.setAttribute('aria-hidden', 'true');
      }
    };

    const syncOverlays = () => {
      stageRafId = null;
      const p = progressRef.current;

      const s1 = evaluateStage(p, STORY_STAGES.entrance);
      applyStageStyle(stage1Ref.current, s1.opacity, 0, s1.shift * -18);

      if (scrollHintRef.current) {
        const hintOp = 1 - smoothstep(0.01, 0.08, p);
        scrollHintRef.current.style.opacity = hintOp.toFixed(3);
      }

      // Subtle scroll-linked parallax drift across Stages 2-5
      const s2 = evaluateStage(p, STORY_STAGES.entering);
      const s2Parallax = (0.26 - p) * 28;
      applyStageStyle(
        stage2Ref.current,
        s2.opacity,
        s2.shift < 0 ? s2.shift * 26 : 0,
        (s2.shift > 0 ? s2.shift * -14 : 0) + s2Parallax
      );

      const s3 = evaluateStage(p, STORY_STAGES.journey);
      const s3Parallax = (0.49 - p) * 26;
      applyStageStyle(
        stage3Ref.current,
        s3.opacity,
        s3.shift < 0 ? -s3.shift * 26 : 0,
        (s3.shift > 0 ? s3.shift * -14 : 0) + s3Parallax
      );

      const s4 = evaluateStage(p, STORY_STAGES.pillars);
      const s4Parallax = (0.72 - p) * 22;
      applyStageStyle(
        stage4Ref.current,
        s4.opacity,
        s4.shift < 0 ? s4.shift * 24 : 0,
        (s4.shift > 0 ? s4.shift * -14 : 0) + s4Parallax
      );

      // Staggered reveal for Rooted Foundations, Emergent Clarity, Flourishing Mastery inside Stage 4
      pillarItemRefs.current.forEach((item, idx) => {
        if (!item) return;
        const start = 0.60 + idx * 0.045;
        const end = start + 0.065;
        const subReveal = smoothstep(start, end, p);
        const combined = Math.min(s4.opacity, subReveal);
        item.style.opacity = combined.toFixed(3);
        item.style.transform = `translate3d(0, ${((1 - subReveal) * 14).toFixed(1)}px, 0)`;
      });

      const s5 = evaluateStage(p, STORY_STAGES.horizon);
      const s5Parallax = (0.95 - p) * 18;
      applyStageStyle(stage5Ref.current, s5.opacity, s5.shift < 0 ? -s5.shift * 24 : 0, s5Parallax);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
    };

    const computeScrollProgress = () => {
      const runway = runwayRef.current;
      if (!runway) return;
      const rect = runway.getBoundingClientRect();
      const maxScroll = runway.offsetHeight - window.innerHeight;
      const next = maxScroll > 0 ? clamp01(-rect.top / maxScroll) : 0;
      progressRef.current = next;

      drawTriggerRef.current?.();
      if (stageRafId === null) {
        stageRafId = requestAnimationFrame(syncOverlays);
      }
    };

    // Trigger Stage 1 entrance choreography cleanly on initial mount
    const mountRevealId = requestAnimationFrame(() => {
      stage1Ref.current?.setAttribute('data-revealed', 'true');
      computeScrollProgress();
    });

    window.addEventListener('scroll', computeScrollProgress, { passive: true });
    window.addEventListener('resize', computeScrollProgress, { passive: true });

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('scroll', computeScrollProgress);
      window.removeEventListener('resize', computeScrollProgress);
      cancelAnimationFrame(mountRevealId);
      if (stageRafId !== null) cancelAnimationFrame(stageRafId);
    };
  }, []);

  // Track visible section below the runway for active nav highlighting
  useEffect(() => {
    const ids = ['pillars', 'journey', 'workspaces'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          setActiveSection(visible[0].target.id);
        } else if (window.scrollY < 400) {
          setActiveSection('');
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35] }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Allow Escape key to close mobile nav drawer cleanly
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const scrollToStage = (targetProgress: number) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const maxScroll = runway.offsetHeight - window.innerHeight;
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: runwayTop + Math.max(0, maxScroll * targetProgress),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleHashNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return;
    const targetId = href.slice(1);
    const targetEl = document.getElementById(targetId);
    if (!targetEl) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    setActiveSection(targetId);
    targetEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="relative min-h-screen text-stone-900 selection:bg-amber-200 selection:text-emerald-950 font-sans">
      {/* Floating Botanical Navigation Bar with Clarity Tooltips & Mobile Menu */}
      <header className="fixed top-0 left-0 right-0 z-40 w-full px-4 sm:px-8 pt-3 sm:pt-4 pb-2">
        <div className="mx-auto max-w-6xl">
          <nav
            className="flex items-center justify-between rounded-full bg-[#FAF8F5]/[0.98] border border-stone-300/90 px-4 sm:px-6 py-2.5 sm:py-3 shadow-md"
            aria-label="Main Navigation"
          >
            <Link href="/" className="flex items-center gap-2 group shrink-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-800 text-amber-300 text-sm font-bold shadow-sm group-hover:scale-105 transition-transform">
                ✦
              </span>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-emerald-950">
                Focus<span className="text-emerald-700">Bridge</span>
              </span>
            </Link>

            {/* Desktop Nav with Contextual Descriptions on Hover & Focus */}
            <div className="hidden lg:flex items-center gap-2 xl:gap-4 text-sm font-semibold text-stone-700">
              {navLinks.map((item) => {
                const isActive = item.isHash && activeSection === item.id;
                const tooltipId = `nav-desc-${item.id}`;
                const linkClasses = `whitespace-nowrap inline-flex items-center rounded-full px-3.5 py-1.5 transition-colors ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-950'
                    : 'text-stone-800 hover:bg-stone-100 hover:text-emerald-900'
                }`;

                return (
                  <div key={item.id} className="group relative">
                    {item.isHash ? (
                      <a
                        href={item.href}
                        onClick={(e) => handleHashNavClick(e, item.href)}
                        aria-describedby={tooltipId}
                        aria-current={isActive ? 'location' : undefined}
                        className={linkClasses}
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link href={item.href} aria-describedby={tooltipId} className={linkClasses}>
                        {item.label}
                      </Link>
                    )}

                    <div
                      id={tooltipId}
                      role="tooltip"
                      className="pointer-events-none invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-60 z-50"
                    >
                      <div className="rounded-xl bg-[#FCFBF8] border border-stone-300 px-3.5 py-2.5 shadow-lg text-left">
                        <p className="text-xs font-bold text-emerald-950">{item.label}</p>
                        <p className="mt-0.5 text-[11px] font-normal leading-snug text-stone-700">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <Link
                href="/login"
                className="whitespace-nowrap rounded-full bg-white border border-stone-300 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-stone-900 hover:bg-stone-50 hover:text-emerald-900 shadow-sm transition-all"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="whitespace-nowrap rounded-full bg-emerald-800 border border-emerald-950 px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-amber-50 hover:bg-emerald-700 hover:text-white shadow-md transition-all"
              >
                Register
              </Link>
              <button
                type="button"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-menu"
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="lg:hidden inline-flex items-center justify-center rounded-full border border-stone-300 bg-white h-9 w-9 text-stone-800 hover:bg-stone-100 transition-colors"
              >
                <span aria-hidden="true" className="text-base font-bold leading-none">
                  {mobileMenuOpen ? '✕' : '☰'}
                </span>
              </button>
            </div>
          </nav>

          {/* Mobile & Tablet Navigation Dropdown with Descriptions */}
          {mobileMenuOpen && (
            <div
              id="mobile-nav-menu"
              className="lg:hidden mt-2 rounded-2xl bg-[#FCFBF8] border border-stone-300 p-3 shadow-xl space-y-1.5"
            >
              {navLinks.map((item) => {
                const isActive = item.isHash && activeSection === item.id;
                const inner = (
                  <>
                    <span className="block text-sm font-bold text-emerald-950">{item.label}</span>
                    <span className="block text-xs text-stone-700 mt-0.5">{item.description}</span>
                  </>
                );
                const cls = `block rounded-xl px-3.5 py-2.5 transition-colors ${
                  isActive ? 'bg-emerald-100/80 border border-emerald-300' : 'hover:bg-stone-100/80'
                }`;

                return item.isHash ? (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleHashNavClick(e, item.href)}
                    className={cls}
                  >
                    {inner}
                  </a>
                ) : (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cls}
                  >
                    {inner}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* SECTION A: Scroll-Driven Pinned Garden Journey */}
      {reducedMotion ? (
        <section
          aria-label="FocusBridge Garden Introduction"
          data-revealed="true"
          className="relative min-h-[82vh] flex items-center justify-center px-6 pt-28 pb-16 overflow-hidden"
        >
          <SequentialBackgroundAnimation totalFrames={39} progressRef={progressRef} drawTriggerRef={drawTriggerRef} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(22,34,31,0.34)_0%,rgba(22,34,31,0.12)_65%,transparent_100%)]"
          />
          <div className="relative z-10 mx-auto max-w-2xl rounded-3xl bg-[#FCFBF8]/[0.98] border border-stone-300 p-8 sm:p-10 text-center shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-900">
              An Ecosystem for Executive Function &amp; Lifelong Growth
            </p>
            <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-emerald-950 leading-[1.15]">
              Where Focus Takes Flight &amp; Potential Truly Blooms
            </h1>
            <p className="mt-4 text-base sm:text-lg text-stone-800 leading-relaxed">
              FocusBridge bridges the gap between ambitious academic goals and daily execution.
              Connecting coaches, students, and academic leaders in a structured environment designed to transform habits into natural mastery.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/register"
                className="w-full sm:w-auto rounded-full bg-emerald-900 px-7 py-3 text-sm font-bold text-amber-50 hover:bg-emerald-800 shadow-md"
              >
                Cultivate Your Organization →
              </Link>
              <Link
                href="/about"
                className="w-full sm:w-auto rounded-full bg-white border border-stone-400 px-6 py-3 text-sm font-bold text-stone-900 hover:bg-stone-50"
              >
                Explore The Methodology
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <section
          ref={runwayRef}
          aria-label="Interactive Garden Journey"
          className="relative h-[440vh] md:h-[520vh]"
        >
          <div className="sticky top-0 h-[100dvh] w-full overflow-hidden">
            {/* Scroll-Controlled 39-Frame Garden Canvas */}
            <SequentialBackgroundAnimation
              totalFrames={39}
              progressRef={progressRef}
              drawTriggerRef={drawTriggerRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            {/* Restrained edge-only readability scrim; keeps center doorway, lantern & butterflies bright and vivid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(22,34,31,0.28)_0%,transparent_24%,transparent_76%,rgba(22,34,31,0.34)_100%)]"
            />

            {/* STAGE 1 — The Garden Entrance (0% scroll) */}
            <div
              ref={stage1Ref}
              data-revealed="false"
              className="absolute inset-0 flex flex-col items-center justify-between px-4 sm:px-6 pt-24 sm:pt-28 pb-16 sm:pb-20 will-change-[opacity,transform]"
            >
              <div className="mx-auto max-w-xl text-center rounded-2xl bg-[#FCFBF8]/[0.97] border border-stone-300 px-6 py-5 sm:px-8 sm:py-6 shadow-[0_18px_42px_rgba(22,34,31,0.24)]">
                <EyebrowReveal delayMs={0}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-700/35 bg-[#FDFBF7] px-3.5 py-1 text-[11px] font-bold uppercase text-emerald-950">
                    <span className="flex h-2 w-2 rounded-full bg-amber-600" />
                    <span>An Ecosystem for Executive Function &amp; Lifelong Growth</span>
                  </span>
                </EyebrowReveal>
                <MaskedWordReveal
                  as="h1"
                  text="Every great transformation begins with a path."
                  baseDelayMs={70}
                  staggerMs={55}
                  className="mt-3 text-2xl sm:text-4xl font-extrabold tracking-tight text-emerald-950 leading-tight"
                />
                <BlurSharpText delayMs={420} className="mt-2 text-sm sm:text-base font-medium text-stone-800">
                  A clearer path begins with a single step.
                </BlurSharpText>
              </div>

              <div ref={scrollHintRef} className="flex flex-col items-center gap-2">
                <span
                  className="fb-rise inline-flex items-center gap-2 rounded-full bg-[#FCFBF8] border border-stone-300 px-4 py-2 text-xs font-bold text-emerald-950 shadow-[0_8px_24px_rgba(22,34,31,0.28)]"
                  style={{ transitionDelay: '540ms' }}
                >
                  <span className="text-amber-700">✦</span>
                  <span>Scroll gently to enter the garden</span>
                  <span className="text-emerald-800 font-bold">↓</span>
                </span>
              </div>
            </div>

            {/* STAGE 2 — Entering the Garden (Left beside glowing archway) */}
            <div
              ref={stage2Ref}
              aria-hidden="true"
              data-revealed="false"
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="absolute inset-0 flex items-center justify-center md:justify-start px-4 sm:px-8 md:pl-12 lg:pl-20 pt-20 pb-14 will-change-[opacity,transform]"
            >
              <div className="w-full max-w-md rounded-2xl bg-[#FCFBF8]/[0.98] border-2 border-stone-300 p-6 sm:p-8 shadow-[0_20px_48px_rgba(22,34,31,0.28)]">
                <EyebrowReveal delayMs={0}>
                  <span className="inline-block text-[11px] font-bold uppercase text-emerald-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full">
                    Entering the Garden
                  </span>
                </EyebrowReveal>
                <BlurSharpText delayMs={110} className="mt-3 text-xs sm:text-sm font-semibold text-amber-900">
                  Discover a better way to think, learn, and grow.
                </BlurSharpText>
                <MaskedWordReveal
                  as="h2"
                  lines={['Where Focus Takes Flight &', 'Potential Truly Blooms']}
                  baseDelayMs={140}
                  staggerMs={55}
                  className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-950 leading-snug"
                />
                <BlurSharpText delayMs={420} className="mt-3 text-sm leading-relaxed text-stone-800">
                  FocusBridge bridges the gap between ambitious academic goals and clear, achievable daily execution.
                </BlurSharpText>
                <div className="mt-5 flex flex-col sm:flex-row gap-3">
                  <Link
                    href="/register"
                    style={{ transitionDelay: '520ms' }}
                    className="fb-rise inline-flex items-center justify-center gap-2 rounded-full bg-emerald-900 border border-amber-400/50 px-5 py-2.5 text-sm font-bold text-amber-50 hover:bg-emerald-800 shadow-md transition-colors"
                  >
                    <span>Cultivate Your Organization</span>
                    <span className="text-amber-300">→</span>
                  </Link>
                  <Link
                    href="/about"
                    style={{ transitionDelay: '640ms' }}
                    className="fb-rise inline-flex items-center justify-center rounded-full bg-white border border-stone-400 px-5 py-2.5 text-sm font-bold text-stone-900 hover:bg-stone-50 transition-colors"
                  >
                    Explore The Methodology
                  </Link>
                </div>
              </div>
            </div>

            {/* STAGE 3 — Discovering the Journey (Right beside butterfly stone path) */}
            <div
              ref={stage3Ref}
              aria-hidden="true"
              data-revealed="false"
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="absolute inset-0 flex items-center justify-center md:justify-end px-4 sm:px-8 md:pr-12 lg:pr-20 pt-20 pb-14 will-change-[opacity,transform]"
            >
              <div className="w-full max-w-md rounded-2xl bg-[#FCFBF8]/[0.98] border-2 border-stone-300 p-6 sm:p-8 shadow-[0_20px_48px_rgba(22,34,31,0.28)]">
                <EyebrowReveal delayMs={0}>
                  <span className="inline-block text-[11px] font-bold uppercase text-emerald-900 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full">
                    Discovering the Journey
                  </span>
                </EyebrowReveal>
                <MaskedWordReveal
                  as="h2"
                  text="Turn scattered ideas into structured thinking."
                  baseDelayMs={100}
                  staggerMs={55}
                  className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-950 leading-snug"
                />
                <BlurSharpText delayMs={360} className="mt-3 text-sm leading-relaxed text-stone-800">
                  Connecting coaches, students, and academic leaders in a structured environment built to turn study habits into steady confidence.
                </BlurSharpText>
                <ul className="mt-4 space-y-2.5 border-t border-stone-200 pt-4 text-xs sm:text-sm text-stone-800">
                  <li className="fb-rise flex items-start gap-2.5" style={{ transitionDelay: '440ms' }}>
                    <span className="text-emerald-800 font-bold">✦</span>
                    <span>Coaches publish tasks with clear, steady instructions.</span>
                  </li>
                  <li className="fb-rise flex items-start gap-2.5" style={{ transitionDelay: '550ms' }}>
                    <span className="text-amber-700 font-bold">✦</span>
                    <span>Smart planning breaks large assignments into manageable steps.</span>
                  </li>
                  <li className="fb-rise flex items-start gap-2.5" style={{ transitionDelay: '660ms' }}>
                    <span className="text-emerald-800 font-bold">✦</span>
                    <span>Study blocks reach your calendar only when you approve them.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* STAGE 4 — The Three Pillars in the Open Garden (Left with staggered reveals) */}
            <div
              ref={stage4Ref}
              aria-hidden="true"
              data-revealed="false"
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="absolute inset-0 flex items-center justify-center md:justify-start px-4 sm:px-8 md:pl-12 lg:pl-20 pt-20 pb-16 will-change-[opacity,transform]"
            >
              <div className="w-full max-w-lg space-y-3">
                <div className="inline-block rounded-2xl bg-[#FCFBF8]/[0.98] border border-stone-300 px-5 py-3 shadow-lg">
                  <EyebrowReveal delayMs={0} className="text-[11px] font-bold uppercase text-emerald-900">
                    The Open Garden • Core Principles
                  </EyebrowReveal>
                  <MaskedWordReveal
                    as="h2"
                    text="The Three Pillars of Transformation"
                    baseDelayMs={90}
                    staggerMs={55}
                    className="text-xl sm:text-2xl font-extrabold text-emerald-950"
                  />
                </div>

                {pillars.map((pillar, idx) => (
                  <div
                    key={pillar.key}
                    ref={(el) => {
                      pillarItemRefs.current[idx] = el;
                    }}
                    className="rounded-xl bg-[#FCFBF8]/[0.98] border border-stone-300 px-4 py-3 sm:px-5 sm:py-3.5 shadow-lg will-change-[opacity,transform]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg" role="img" aria-label={pillar.title}>
                          {pillar.icon}
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-emerald-950">
                          {pillar.title}
                        </h3>
                      </div>
                      <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-950">
                        {pillar.badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-stone-800">
                      {pillar.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* STAGE 5 — Meadow Horizon & Handoff to Product Discovery */}
            <div
              ref={stage5Ref}
              aria-hidden="true"
              data-revealed="false"
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="absolute inset-0 flex items-center justify-center md:justify-end px-4 sm:px-8 md:pr-12 lg:pr-20 pt-20 pb-16 will-change-[opacity,transform]"
            >
              <div className="w-full max-w-md rounded-2xl bg-[#FCFBF8]/[0.98] border-2 border-amber-300 p-6 sm:p-8 shadow-[0_20px_48px_rgba(22,34,31,0.28)]">
                <EyebrowReveal delayMs={0}>
                  <span className="inline-block text-[11px] font-bold uppercase text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full">
                    The Path Ahead
                  </span>
                </EyebrowReveal>
                <MaskedWordReveal
                  as="h2"
                  text="Step into your dedicated sanctuary."
                  baseDelayMs={100}
                  staggerMs={55}
                  className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-emerald-950 leading-snug"
                />
                <BlurSharpText delayMs={360} className="mt-3 text-sm leading-relaxed text-stone-800">
                  Continue scrolling to explore the Three Pillars, the connected four-stage coaching journey, and dedicated workspaces for leaders, coaches, and students.
                </BlurSharpText>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href="#pillars"
                    onClick={(e) => handleHashNavClick(e, '#pillars')}
                    style={{ transitionDelay: '480ms' }}
                    className="fb-rise inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-bold text-amber-50 hover:bg-emerald-700 shadow-md transition-colors"
                  >
                    <span>Explore Product Details</span>
                    <span>↓</span>
                  </a>
                  <Link
                    href="/register"
                    style={{ transitionDelay: '600ms' }}
                    className="fb-rise inline-flex items-center rounded-full bg-white border border-stone-400 px-5 py-2.5 text-sm font-bold text-stone-900 hover:bg-stone-50 transition-colors"
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            </div>

            {/* Subtle Interactive Garden Journey Progress Rail */}
            <div className="absolute bottom-3 left-0 right-0 z-20 px-4 sm:px-8 pointer-events-none">
              <div className="mx-auto max-w-xl rounded-full bg-[#FCFBF8]/[0.97] border border-stone-300 px-4 py-2 shadow-lg pointer-events-auto">
                <div className="relative h-1.5 w-full rounded-full bg-stone-200 overflow-hidden mb-1.5">
                  <div
                    ref={progressBarRef}
                    style={{ transform: 'scaleX(0)' }}
                    className="h-full w-full origin-left bg-emerald-700 rounded-full will-change-transform"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-semibold text-stone-700">
                  {timelineStops.map((stop) => (
                    <button
                      key={stop.label}
                      type="button"
                      onClick={() => scrollToStage(stop.target)}
                      className="hover:text-emerald-950 transition-colors px-1.5 py-0.5 rounded"
                    >
                      {stop.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION B: Continuous Botanical Continuation */}
      <main className="relative z-10 bg-transparent">
        {/* Seamless Horizon Bridge Band */}
        <div className="w-full h-12 bg-gradient-to-b from-[#FAF8F5]/90 to-transparent pointer-events-none" />

        {/* Section 1: The Three Pillars of Transformation — Exact 8-Step Sequence */}
        <ScrollRevealSection
          id="pillars"
          ariaLabelledBy="pillars-heading"
          className="relative px-6 py-16 sm:py-20 max-w-6xl mx-auto scroll-mt-24"
        >
          <div className="text-center max-w-2xl mx-auto mb-14 rounded-2xl bg-[#FCFBF8]/[0.97] border border-stone-300/90 px-6 py-6 shadow-sm">
            {/* Step 1: CORE PRINCIPLES eyebrow (letter-spacing expansion + fade) */}
            <EyebrowReveal delayMs={0}>
              <span className="inline-block text-xs font-bold uppercase text-emerald-900 bg-amber-100 border border-amber-300/90 px-3 py-1 rounded-full">
                Core Principles
              </span>
            </EyebrowReveal>
            {/* Step 2: Word-by-word masked reveal */}
            <div id="pillars-heading">
              <MaskedWordReveal
                as="h2"
                text="The Three Pillars of Transformation"
                baseDelayMs={100}
                staggerMs={55}
                className="mt-4 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight"
              />
            </div>
            {/* Step 3: Blur-to-sharp subtitle */}
            <BlurSharpText delayMs={380} className="mt-3 text-stone-800 font-medium">
              Simple, practical principles designed to help school and college students build better habits, clarity, and confidence.
            </BlurSharpText>
          </div>

          {/* Step 4: Right-to-left continuous marquee of Three Pillar cards */}
          <div
            style={{ transitionDelay: '360ms' }}
            className="fb-rise fb-marquee-viewport overflow-hidden py-3 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
          >
            <div className="fb-marquee-track">
              {[0, 1].map((loopIdx) => (
                <div
                  key={loopIdx}
                  aria-hidden={loopIdx === 1 ? true : undefined}
                  className={`flex shrink-0 items-stretch gap-6 sm:gap-8 pr-6 sm:pr-8 ${
                    loopIdx === 0 ? 'fb-marquee-primary' : 'fb-marquee-duplicate'
                  }`}
                >
                  {pillars.map((p, idx) => {
                    const cardDelay = 380 + idx * 110;
                    return (
                      <div
                        key={`${loopIdx}-${p.key}`}
                        className="fb-marquee-card w-[285px] sm:w-[330px] lg:w-[360px] shrink-0 rounded-2xl bg-[#FCFBF8] border-2 border-stone-300/90 p-7 sm:p-8 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            {/* Step 5: Icon scales gently from 0.92 -> 1 */}
                            <span
                              className="fb-icon-scale inline-block text-4xl"
                              role={loopIdx === 0 ? 'img' : undefined}
                              aria-label={loopIdx === 0 ? p.title : undefined}
                              style={{ transitionDelay: `${cardDelay + 60}ms` }}
                            >
                              {p.icon}
                            </span>
                            {/* Step 6: Category badge fades in */}
                            <span
                              className="fb-fade rounded-full bg-emerald-100 border border-emerald-300 px-3 py-0.5 text-xs font-bold text-emerald-900"
                              style={{ transitionDelay: `${cardDelay + 110}ms` }}
                            >
                              {p.badge}
                            </span>
                          </div>
                          {/* Step 7: Card title reveals with subtle upward movement */}
                          <div className="fb-rise" style={{ transitionDelay: `${cardDelay + 150}ms` }}>
                            <h3 className="text-xl font-bold text-emerald-950">{p.title}</h3>
                            <p className="text-xs font-semibold uppercase tracking-wider text-amber-900 mt-1">
                              {p.subtitle}
                            </p>
                          </div>
                          {/* Step 8: Description fades in last */}
                          <p
                            className="fb-blur-reveal mt-4 text-sm leading-relaxed text-stone-800 font-normal"
                            style={{ transitionDelay: `${cardDelay + 210}ms` }}
                          >
                            {p.body}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </ScrollRevealSection>

        {/* Section 2: How It Works — Connected 4-Stage User Journey */}
        <ScrollRevealSection
          id="journey"
          ariaLabelledBy="journey-heading"
          className="relative px-6 py-16 sm:py-20 max-w-6xl mx-auto scroll-mt-24"
        >
          <div className="text-center max-w-2xl mx-auto mb-14 rounded-2xl bg-[#FCFBF8]/[0.97] border border-stone-300/90 px-6 py-6 shadow-sm">
            <EyebrowReveal delayMs={0}>
              <span className="inline-block text-xs font-bold uppercase text-emerald-900 bg-amber-100 border border-amber-300/90 px-3 py-1 rounded-full">
                How It Works
              </span>
            </EyebrowReveal>
            <div id="journey-heading">
              <MaskedWordReveal
                as="h2"
                text="How FocusBridge Unfolds"
                baseDelayMs={100}
                staggerMs={55}
                className="mt-4 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight"
              />
            </div>
            <BlurSharpText delayMs={340} className="mt-3 text-stone-800 font-medium">
              Four connected steps moving smoothly from initial setup to everyday focus and measurable student growth.
            </BlurSharpText>
          </div>

          {/* Desktop Connected 4-Step Horizontal Progression */}
          <div className="hidden lg:block relative">
            <div
              aria-hidden="true"
              style={{ transitionDelay: '360ms' }}
              className="fb-line-x absolute top-6 left-[12.5%] right-[12.5%] h-0.5 bg-emerald-400/80 z-0"
            />
            <ol className="relative z-10 grid grid-cols-4 gap-6">
              {coachingStages.map((stage, idx) => (
                <li
                  key={stage.step}
                  style={{ transitionDelay: `${420 + idx * 140}ms` }}
                  className="fb-rise flex flex-col items-center"
                >
                  <div className="relative flex items-center justify-center w-full mb-5">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-800 border-4 border-[#FAF8F5] text-sm font-extrabold text-amber-100 shadow-md">
                      {stage.step}
                    </span>
                    {idx < coachingStages.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute right-[-16px] top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full bg-[#FCFBF8] border border-emerald-300 text-xs font-bold text-emerald-800 shadow-xs"
                      >
                        →
                      </span>
                    )}
                  </div>

                  <div className="w-full flex-1 rounded-2xl bg-[#FCFBF8] border border-stone-300 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                    <div>
                      <span className="text-[11px] font-black tracking-widest text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                        STEP {stage.step}
                      </span>
                      <h3 className="mt-3.5 text-lg font-bold text-emerald-950 leading-snug">
                        {stage.title}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-800 mt-1">
                        {stage.subtitle}
                      </p>
                      <p className="mt-3 text-xs leading-relaxed text-stone-700">
                        {stage.body}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Mobile & Tablet Connected Vertical Timeline */}
          <div className="lg:hidden relative max-w-2xl mx-auto">
            <div
              aria-hidden="true"
              style={{ transitionDelay: '320ms' }}
              className="fb-line-y absolute left-5 top-6 bottom-6 w-0.5 bg-emerald-400/80 z-0"
            />
            <ol className="relative z-10 space-y-6">
              {coachingStages.map((stage, idx) => (
                <li
                  key={stage.step}
                  style={{ transitionDelay: `${380 + idx * 120}ms` }}
                  className="fb-rise relative pl-14"
                >
                  <span className="absolute left-0 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-800 border-4 border-[#FAF8F5] text-xs font-extrabold text-amber-100 shadow-md">
                    {stage.step}
                  </span>
                  <div className="rounded-2xl bg-[#FCFBF8] border border-stone-300 p-5 sm:p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black tracking-widest text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-md">
                        STEP {stage.step}
                      </span>
                      {idx < coachingStages.length - 1 && (
                        <span aria-hidden="true" className="text-xs font-semibold text-emerald-700">
                          Next ↓
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-emerald-950 leading-snug">
                      {stage.title}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                      {stage.subtitle}
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-stone-700">
                      {stage.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </ScrollRevealSection>

        {/* Section 3: Workspaces — Role-Based Clarity */}
        <ScrollRevealSection
          id="workspaces"
          ariaLabelledBy="workspaces-heading"
          className="relative px-6 py-16 sm:py-20 max-w-6xl mx-auto scroll-mt-24"
        >
          <div className="text-center max-w-2xl mx-auto mb-14 rounded-2xl bg-[#FCFBF8]/[0.97] border border-stone-300/90 px-6 py-6 shadow-sm">
            <EyebrowReveal delayMs={0}>
              <span className="inline-block text-xs font-bold uppercase text-emerald-900 bg-amber-100 border border-amber-300/90 px-3 py-1 rounded-full">
                Workspaces &amp; Roles
              </span>
            </EyebrowReveal>
            <div id="workspaces-heading">
              <MaskedWordReveal
                as="h2"
                text="Tailored Sanctuaries for Every Role"
                baseDelayMs={100}
                staggerMs={55}
                className="mt-4 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight"
              />
            </div>
            <BlurSharpText delayMs={360} className="mt-3 text-stone-800 font-medium">
              Each person in FocusBridge sees only the tools built for their role, keeping responsibilities clear and student data protected.
            </BlurSharpText>
          </div>

          <div className="grid gap-8 lg:grid-cols-3">
            {roleSanctuaries.map((r, idx) => (
              <div
                key={r.role}
                style={{ transitionDelay: `${420 + idx * 140}ms` }}
                className="fb-rise rounded-2xl bg-[#FCFBF8] border-2 border-stone-300/90 p-7 sm:p-8 shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-block rounded-md bg-emerald-900 text-amber-100 text-xs font-bold px-3 py-1 uppercase tracking-wider">
                      {r.role}
                    </span>
                    <span className="text-[11px] font-semibold text-stone-600">
                      {r.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-emerald-950">
                    {r.tagline}
                  </h3>

                  <dl className="mt-4 space-y-3 border-t border-stone-200 pt-4 text-xs sm:text-sm">
                    <div>
                      <dt className="font-bold text-emerald-900 uppercase tracking-wide text-[11px]">
                        Who it&apos;s for
                      </dt>
                      <dd className="mt-0.5 text-stone-800 leading-relaxed">{r.intendedFor}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-emerald-900 uppercase tracking-wide text-[11px]">
                        Responsibilities
                      </dt>
                      <dd className="mt-0.5 text-stone-800 leading-relaxed">{r.responsibilities}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-emerald-900 uppercase tracking-wide text-[11px]">
                        What you can do inside
                      </dt>
                      <dd className="mt-0.5 text-stone-700 leading-relaxed">{r.capabilities}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-200 space-y-2">
                  <Link
                    href={r.primaryHref}
                    className="w-full inline-flex items-center justify-between rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-amber-50 hover:bg-emerald-700 shadow-sm transition-colors"
                  >
                    <span>{r.primaryLabel}</span>
                    <span>→</span>
                  </Link>
                  {r.secondaryHref && r.secondaryLabel && (
                    <Link
                      href={r.secondaryHref}
                      className="block text-center text-xs font-semibold text-emerald-900 hover:underline pt-1"
                    >
                      {r.secondaryLabel}
                    </Link>
                  )}
                  {r.helperNote && (
                    <p className="text-[11px] leading-snug text-stone-600 text-center pt-0.5">
                      {r.helperNote}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollRevealSection>

        {/* Section 4: Final Call to Action with Clear Decision Guidance */}
        <ScrollRevealSection
          ariaLabelledBy="cta-heading"
          className="relative px-6 py-16 sm:py-20 max-w-4xl mx-auto text-center"
        >
          <div className="rounded-3xl bg-[#FCFBF8] border-2 border-amber-300/90 p-8 sm:p-12 shadow-xl">
            <span className="fb-icon-scale flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-emerald-800 text-amber-300 text-xl font-bold shadow-md">
              ✦
            </span>
            <div id="cta-heading">
              <MaskedWordReveal
                as="h2"
                text="Ready to Cultivate Lifelong Independence?"
                baseDelayMs={100}
                staggerMs={55}
                className="mt-6 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight"
              />
            </div>
            <BlurSharpText delayMs={360} className="mt-4 text-base sm:text-lg text-stone-800 max-w-xl mx-auto">
              Choose the option below that matches whether you are setting up a new organization or returning to your existing FocusBridge account.
            </BlurSharpText>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 max-w-2xl mx-auto text-left">
              <div
                style={{ transitionDelay: '460ms' }}
                className="fb-rise rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 flex flex-col justify-between"
              >
                <Link
                  href="/register"
                  className="w-full inline-flex items-center justify-center rounded-full bg-emerald-800 border border-emerald-950 px-6 py-3.5 text-sm sm:text-base font-bold text-amber-50 hover:bg-emerald-700 hover:text-white shadow-md transition-all"
                >
                  Register Your Organization
                </Link>
                <p className="mt-3 text-xs sm:text-sm text-stone-700 leading-relaxed text-center">
                  For institutions and organizations setting up a new FocusBridge workspace for their community.
                </p>
              </div>

              <div
                style={{ transitionDelay: '600ms' }}
                className="fb-rise rounded-2xl border border-stone-300 bg-white p-5 flex flex-col justify-between"
              >
                <Link
                  href="/login"
                  className="w-full inline-flex items-center justify-center rounded-full bg-white border-2 border-stone-400 px-6 py-3.5 text-sm sm:text-base font-bold text-stone-900 hover:bg-stone-50 shadow-sm transition-all"
                >
                  Sign In To Workspace
                </Link>
                <p className="mt-3 text-xs sm:text-sm text-stone-700 leading-relaxed text-center">
                  For existing FocusBridge leaders, coaches, and students who already have an account and want to access their workspace.
                </p>
              </div>
            </div>
          </div>
        </ScrollRevealSection>
      </main>

      {/* Redesigned Botanical Footer */}
      <footer className="relative z-10 border-t border-emerald-900 bg-[#16221F] text-stone-300 px-6 py-12">
        <div className="mx-auto max-w-6xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-amber-300 text-sm font-bold">
              ✦
            </span>
            <div>
              <p className="text-base font-bold text-amber-50">FocusBridge</p>
              <p className="text-xs text-emerald-400">Executive Function Coaching Platform</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-sm font-medium text-stone-300">
            <Link href="/" className="hover:text-amber-300 transition-colors">Home</Link>
            <Link href="/about" className="hover:text-amber-300 transition-colors">About</Link>
            <a href="#pillars" onClick={(e) => handleHashNavClick(e, '#pillars')} className="hover:text-amber-300 transition-colors">Pillars</a>
            <a href="#journey" onClick={(e) => handleHashNavClick(e, '#journey')} className="hover:text-amber-300 transition-colors">How It Works</a>
            <a href="#workspaces" onClick={(e) => handleHashNavClick(e, '#workspaces')} className="hover:text-amber-300 transition-colors">Workspaces</a>
            <Link href="/login" className="hover:text-amber-300 transition-colors">Sign In</Link>
            <Link href="/register" className="hover:text-amber-300 transition-colors">Register</Link>
          </div>

          <p className="text-xs text-stone-400">
            © {new Date().getFullYear()} FocusBridge. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
