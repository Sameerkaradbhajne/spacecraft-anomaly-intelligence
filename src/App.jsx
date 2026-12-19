import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomCursor, TopNav } from './components';
import { InterludeBand } from './components/InterludeBand';
import { IntroCurtain } from './components/IntroCurtain';
import { ScrollProgress } from './components/ScrollProgress';
import { Hero } from './sections/Hero';
import { Overview } from './sections/Overview';
import { Insights } from './sections/Insights';
import { useData } from './hooks/useData';
import { useFilters } from './data/FilterContext';
import { useLenisScroll } from './hooks/LenisContext';
import { useTheme } from './hooks/useTheme';
import { IMAGES_ENABLED, INTRO_ENABLED, TEAM_NAME, computeHealthStatus } from './config';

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
          <img
            src="/images/footer-horizon.webp"
            alt=""
            aria-hidden="true"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            className={`footer-bg-mask pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom ${
              theme === 'light' ? 'opacity-[0.09] invert' : 'opacity-[0.2]'
            }`}
            style={{ filter: 'grayscale(1) contrast(1.15) brightness(0.8)' }}
          />
        ) : null}
        <div className="relative z-10 mx-auto max-w-shell border-x border-line px-4 py-12 md:px-6 md:py-16">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle tabular">
            <span>{vehicle} / ORBIT {orbit.toLocaleString('en-US')}</span>
            <span>STRICT MONOCHROME SYSTEM</span>
          </div>

          <h2 className="font-display text-[clamp(44px,8.5vw,136px)] font-normal leading-[0.88] tracking-[-0.04em] text-fg">
            Spacecraft Anomaly
            <br />
            <span className="italic">Intelligence.</span>
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-4 border-t border-line pt-6 font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle sm:grid-cols-3">
            <div>
              <span className="block text-fg">TEAM</span>
              <span className="mt-1 block">{TEAM_NAME}</span>
            </div>
            <div>
              <span className="block text-fg">DATASET</span>
              <span className="mt-1 block">MOCK DATA, REPLACE VIA adapter.js</span>
            </div>
            <div className="sm:text-right">
              <span className="block text-fg">VERSION</span>
              <span className="mt-1 block tabular">V1.0 / UI ONLY</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
