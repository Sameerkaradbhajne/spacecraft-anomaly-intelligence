import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CustomCursor, TopNav } from './components';
import { InterludeBand } from './components/InterludeBand';
import { IntroCurtain } from './components/IntroCurtain';
import { ScrollProgress } from './components/ScrollProgress';
import { Starfield } from './components/Starfield';
import { Hero } from './sections/Hero';
import { Overview } from './sections/Overview';
import { Insights } from './sections/Insights';
import { useData } from './hooks/useData';
import { useFilters } from './data/FilterContext';
import { useLenisScroll } from './hooks/LenisContext';
import { useTheme } from './hooks/useTheme';
import {
  FOOTER_IMAGE,
  HERO_STARS,
  IMAGE_COLOUR,
  IMAGE_FADE_IN_ENABLED,
  IMAGES_ENABLED,
  INTRO_ENABLED,
  TEAM_NAME,
  computeHealthStatus,
} from './config';

// Code-split heavy Plotly sections so initial paint stays light
const Telemetry = lazy(() =>
  import('./sections/Telemetry').then((m) => ({ default: m.Telemetry }))
);
const Alerts = lazy(() =>
  import('./sections/Alerts').then((m) => ({ default: m.Alerts }))
);

function SectionSkeleton({ id, label }) {
  return (
    <section
      id={id}
      role="status"
      aria-label={`Loading ${label}`}
      className="relative w-full scroll-mt-nav pt-24 pb-8"
    >
      <div className="mb-6 h-px w-full bg-line" />
      <div className="mb-12 flex items-end justify-between">
        <div className="skeleton-bar h-10 w-48" />
        <div className="skeleton-bar h-4 w-28" />
      </div>
      <div className="border border-line bg-surface p-5">
        <div className="skeleton-bar h-3 w-40" />
        <div className="skeleton-bar my-6 h-64 w-full" />
        <div className="skeleton-bar h-3 w-28" />
      </div>
    </section>
  );
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const prefersReduced = useReducedMotion();
  const { scrollToSection } = useLenisScroll();

  const { data, loading: dataLoading, error: dataError, reload } = useData();
  const { selectedChannels, setSelectedChannels, setSelectedAlertId } = useFilters();
  const [activeSection, setActiveSection] = useState('overview');

  const { manifest, telemetry, scores, alerts, channels: channelDefs } = data;
  const initializedRef = useRef(false);

  // Initialize all channels active once on first data load only
  useEffect(() => {
    if (!initializedRef.current && channelDefs.length > 0) {
      initializedRef.current = true;
      setSelectedChannels(channelDefs.map((c) => c.key));
    }
  }, [channelDefs, setSelectedChannels]);

  const healthStatus = useMemo(() => {
    const latestScore = scores.length ? scores[scores.length - 1].anomaly_score : 0;
    return computeHealthStatus(alerts, latestScore);
  }, [alerts, scores]);

  // Track active nav section while scrolling
  useEffect(() => {
    const ids = ['overview', 'telemetry', 'alerts', 'insights'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // DEMO: select first CRIT alert (fallback to highest peak_score) and scroll to Section 03
  const handleDemo = useCallback(() => {
    if (alerts.length) {
      const target =
        alerts.find((a) => a.severity === 'CRIT') ||
        [...alerts].sort((a, b) => b.peak_score - a.peak_score)[0];
      if (target) {
        setSelectedAlertId(target.id);
      }
    }
    scrollToSection('alerts');
  }, [alerts, setSelectedAlertId, scrollToSection]);

  const vehicle = manifest?.vehicle ?? 'SAT-07';
  const orbit = manifest?.orbit ?? 4182;

  return (
    <div className="relative min-h-screen bg-bg text-fg">
      {/* Subtle 4% opacity monochrome film grain */}
      <div className="grain-overlay" aria-hidden="true" />

      {/* 1px top scroll progress rule */}
      <ScrollProgress />

      {/* Optional session-once mono intro curtain */}
      {INTRO_ENABLED ? <IntroCurtain /> : null}

      {/* Custom difference-mode dot cursor */}
      <CustomCursor />

      {/* Fixed monochrome top navigation */}
      <TopNav
        vehicle={vehicle}
        health={dataLoading ? 'SYNCING' : healthStatus}
        theme={theme}
        onToggleTheme={toggleTheme}
        onDemo={handleDemo}
        activeSection={activeSection}
      />

      {/* Full-viewport 100vh Hero + 3D Satellite + adapter-driven Ticker */}
      <Hero
        manifest={manifest}
        telemetry={telemetry}
        scores={scores}
        alerts={alerts}
        channels={channelDefs}
        theme={theme}
        loading={dataLoading}
        error={dataError}
      />

      {/* Main 12-column hairline grid shell */}
      <main className="relative mx-auto max-w-shell">
        <div
          aria-hidden="true"
          className="hairline-grid-bg pointer-events-none absolute inset-0 opacity-35"
        />

        <div className="relative z-10 border-x border-line px-4 md:px-6">
          {/* Global adapter error banner (if fetch fails) */}
          {dataError ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-fg bg-inv-bg px-5 py-4 font-mono text-xs uppercase text-inv-fg">
              <span>ADAPTER ERROR: {dataError}</span>
              <button
                type="button"
                onClick={reload}
                className="border border-inv-fg px-3 py-1 text-micro tracking-[0.1em] hover:bg-inv-fg hover:text-inv-bg"
              >
                RETRY
              </button>
            </div>
          ) : null}

          {/* Section 01: Asymmetric Overview */}
          <Overview
            telemetry={telemetry}
            scores={scores}
            alerts={alerts}
            channels={channelDefs}
            loading={dataLoading}
            error={dataError}
          />
        </div>

        {/* Full-width monochrome editorial interlude band */}
        {IMAGES_ENABLED ? <InterludeBand /> : null}

        <div className="relative z-10 border-x border-line px-4 md:px-6">
          {/* Section 02: Lazy-loaded Stacked Monochrome Telemetry */}
          <Suspense fallback={<SectionSkeleton id="telemetry" label="Telemetry" />}>
            <Telemetry
              telemetry={telemetry}
              scores={scores}
              alerts={alerts}
              channels={channelDefs}
              theme={theme}
              loading={dataLoading}
              error={dataError}
            />
          </Suspense>

          {/* Section 03: Lazy-loaded Alerts Table + Explainability + Normal vs Abnormal */}
          <Suspense fallback={<SectionSkeleton id="alerts" label="Alerts" />}>
            <Alerts
              telemetry={telemetry}
              alerts={alerts}
              channels={channelDefs}
              theme={theme}
              loading={dataLoading}
              error={dataError}
            />
          </Suspense>

          {/* Section 04: Editorial Insights */}
          <Insights
            telemetry={telemetry}
            scores={scores}
            alerts={alerts}
            channels={channelDefs}
            loading={dataLoading}
            error={dataError}
          />
        </div>
      </main>

      {/* Editorial monochrome footer */}
      <footer className="relative overflow-hidden border-t border-line bg-bg">
        {IMAGES_ENABLED ? (
          FOOTER_IMAGE === 'nebula' && IMAGE_COLOUR ? (
            <>
              <picture
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <source
                  media="(max-width: 767px)"
                  srcSet="/images/footer-nebula-mobile.webp"
                />
                <img
                  src="/images/footer-nebula.webp"
                  alt=""
                  width={1920}
                  height={1080}
                  loading="lazy"
                  decoding="async"
                  className={`footer-nebula-scale h-full w-full object-cover object-[30%_60%] ${
                    theme === 'light' ? 'opacity-[0.18] invert' : 'opacity-[0.7]'
                  }`}
                  style={
                    theme === 'light'
                      ? { filter: 'grayscale(1)' }
                      : undefined
                  }
                />
              </picture>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    theme === 'light'
                      ? [
                          'linear-gradient(to bottom, #FFFFFF 0%, rgba(255,255,255,0) 8%)',
                          'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0) 15%)',
                        ].join(', ')
                      : [
                          'linear-gradient(to bottom, #000000 0%, rgba(0,0,0,0) 8%)',
                          'linear-gradient(to top, #000000 0%, rgba(0,0,0,0) 15%)',
                          'radial-gradient(circle at 46% 58%, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0) 20%)',
                        ].join(', '),
                }}
              />
              {HERO_STARS && theme !== 'light' ? (
                <Starfield count={30} twinkleCount={3} seed={707} className="footer-stars-mask" />
              ) : null}
            </>
          ) : (
            <>
              <motion.img
                src={IMAGE_COLOUR ? '/images/earth-night.webp' : '/images/footer-horizon.webp'}
                alt=""
                aria-hidden="true"
                width={IMAGE_COLOUR ? 1920 : 1600}
                height={IMAGE_COLOUR ? 1080 : 900}
                loading="lazy"
                decoding="async"
                initial={IMAGE_FADE_IN_ENABLED && !prefersReduced ? { opacity: 0 } : false}
                whileInView={{
                  opacity: IMAGE_COLOUR
                    ? theme === 'light'
                      ? 0.15
                      : 0.4
                    : theme === 'light'
                      ? 0.25
                      : 0.45,
                }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: IMAGE_FADE_IN_ENABLED && !prefersReduced ? 0.7 : 0,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`pointer-events-none absolute w-full object-cover ${
                  IMAGE_COLOUR
                    ? 'inset-0 h-full scale-y-[-1] object-[50%_75%]'
                    : 'inset-x-0 bottom-[6%] h-[82%] object-[50%_92%]'
                } ${theme === 'light' ? 'invert' : ''}`}
                style={
                  !IMAGE_COLOUR || theme === 'light'
                    ? { filter: 'grayscale(1) contrast(1.2) brightness(0.9)' }
                    : undefined
                }
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    theme === 'light'
                      ? 'linear-gradient(to top, #FFFFFF 0%, rgba(255,255,255,0.65) 35%, rgba(255,255,255,0) 75%)'
                      : 'linear-gradient(to top, #000000 0%, rgba(0,0,0,0.65) 35%, rgba(0,0,0,0) 75%)',
                }}
              />
              {HERO_STARS && theme !== 'light' ? (
                <Starfield count={60} twinkleCount={5} seed={707} className="footer-stars-mask" />
              ) : null}
            </>
          )
        ) : null}
        <div className="relative z-10 mx-auto flex min-h-[70vh] max-w-shell flex-col justify-between border-x border-line px-4 py-12 md:px-6 md:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 font-mono text-xs uppercase tracking-[0.1em] text-fg-muted tabular">
            <span>{vehicle} / ORBIT {orbit.toLocaleString('en-US')}</span>
            <span>SAT-07 / GROUND SEGMENT / UTC</span>
          </div>

          <h2
            className="my-auto py-12 font-display text-[clamp(44px,8.5vw,136px)] font-normal leading-[0.9] tracking-[-0.035em] text-fg"
            style={theme !== 'light' ? { textShadow: '0 0 24px rgba(0,0,0,0.55)' } : undefined}
          >
            Spacecraft Anomaly
            <br />
            <span className="italic">Intelligence.</span>
          </h2>

          <div
            className={`grid grid-cols-1 gap-6 border-t border-line pt-6 font-mono text-fg-muted sm:grid-cols-3 ${
              theme !== 'light'
                ? 'bg-[linear-gradient(to_top,rgba(0,0,0,0.45)_0%,rgba(0,0,0,0)_100%)]'
                : ''
            }`}
          >
            <div>
              <span className="block text-xs uppercase tracking-[0.1em] text-fg">TEAM</span>
              <span className="mt-1.5 block text-sm text-fg-muted">{TEAM_NAME}</span>
            </div>
            <div>
              <span className="block text-xs uppercase tracking-[0.1em] text-fg">DATASET</span>
              <span className="mt-1.5 block text-sm text-fg-muted">MOCK DATA, REPLACE VIA adapter.js</span>
            </div>
            <div className="sm:text-right">
              <span className="block text-xs uppercase tracking-[0.1em] text-fg">VERSION</span>
              <span className="mt-1.5 block text-sm text-fg-muted tabular">V1.0 / UI ONLY</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
