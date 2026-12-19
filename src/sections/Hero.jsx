import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Button, Ticker } from '../components';
import { SatelliteSvgFallback } from '../components/SatelliteSvgFallback';
import { useUtcClock } from '../hooks/useUtcClock';
import { MOTION } from '../styles/tokens';

const SatelliteCanvas = lazy(() => import('../components/SatelliteCanvas'));

const HEADLINE_LINES = [
  { text: 'SIGNAL', italic: false },
  { text: 'IN THE', italic: true },
  { text: 'NOISE.', italic: false },
];

function scrollToId(id) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * 100vh monochrome hero on the 12-column hairline grid.
 * Reserves a framed right-hand viewport for the Step 8 3D satellite canvas.
 */
export function Hero({
  manifest,
  telemetry = [],
  scores = [],
  alerts = [],
  channels = [],
  loading = false,
  error = null,
}) {
  const utc = useUtcClock();

  const vehicle = manifest?.vehicle ?? 'SAT-07';
  const orbit = manifest?.orbit ?? 4182;
  const link = manifest?.link ?? 'NOMINAL';

  // Derive live ticker items strictly from adapter data
  const latestTel = telemetry.length ? telemetry[telemetry.length - 1] : null;
  const latestScore = scores.length ? scores[scores.length - 1] : null;

  const tickerItems = latestTel
    ? [
        ...channels.map((ch) => {
          const val = latestTel[ch.key];
          const formatted =
            typeof val === 'number'
              ? Math.abs(val) < 1
                ? val.toFixed(4)
                : val.toFixed(2)
              : '---';
          return `${ch.key.toUpperCase()} ${formatted} ${ch.unit}`.trim();
        }),
        `ANOMALY SCORE ${latestScore ? latestScore.anomaly_score.toFixed(2) : '---'}`,
        `ACTIVE ALERTS ${String(alerts.length).padStart(2, '0')}`,
        `${vehicle} / ORBIT ${orbit.toLocaleString('en-US')}`,
        `LINK ${link}`,
      ]
    : manifest?.ticker ?? [];

  return (
    <section
      id="top"
      className="relative flex w-full flex-col bg-bg pt-nav"
    >
      {/* 100vh minus fixed nav height */}
      <div className="relative mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-shell flex-col border-x border-line">
        {/* Visible 12-column vertical hairline grid */}
        <div
          aria-hidden="true"
          className="hairline-grid-bg pointer-events-none absolute inset-0 opacity-60"
        />

        {/* Top Bar Row */}
        <div className="relative z-10 grid grid-cols-12 items-center border-b border-line px-4 py-3 md:px-6">
          <div className="col-span-12 flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-label uppercase tracking-[0.08em] text-fg-muted">
              SPACECRAFT ANOMALY INTELLIGENCE / V1.0
            </p>
            <p className="font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle tabular">
              {error
                ? `ADAPTER ERROR: ${error}`
                : loading
                  ? 'SYNCING TELEMETRY STREAM...'
                  : `TEL ${telemetry.length.toLocaleString('en-US')} / SCR ${scores.length.toLocaleString('en-US')} / ALT ${alerts.length} / CH ${channels.length}`}
            </p>
          </div>
        </div>

        {/* Middle Hero Field: Massive Headline + Reserved 3D Viewport */}
        <div className="relative z-10 grid flex-1 grid-cols-1 gap-8 px-4 py-8 md:px-6 lg:grid-cols-12 lg:items-center lg:gap-0 lg:py-6">
          {/* Headline spanning majority of width */}
          <div className="lg:col-span-8 lg:pr-6">
            <h1 className="font-display text-[clamp(64px,11.8vw,168px)] font-normal leading-[0.86] tracking-[-0.04em] text-fg">
              {HEADLINE_LINES.map((line, index) => (
                <span key={line.text} className="block overflow-hidden">
                  <motion.span
                    className={`block ${line.italic ? 'italic' : ''}`}
                    initial={{ y: '108%' }}
                    animate={{ y: '0%' }}
                    transition={{
                      duration: MOTION.revealDuration,
                      delay: 0.08 * index,
                      ease: MOTION.easeOut,
                    }}
                  >
                    {line.text}
                  </motion.span>
                </span>
              ))}
            </h1>
          </div>

          {/* Right-side 3D satellite viewport */}
          <div className="lg:col-span-4 lg:pl-4">
            <div
              id="hero-3d-slot"
              aria-label="Interactive 3D spacecraft model"
              className="relative flex aspect-square w-full flex-col justify-between overflow-hidden border border-line bg-black lg:aspect-[4/5]"
            >
              {/* Crosshair "+" intersection marks at all 4 corners */}
              <span aria-hidden="true" className="crosshair-mark -left-[5px] -top-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -right-[5px] -top-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -left-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -right-[5px]" />

              <div className="pointer-events-none relative z-10 flex items-center justify-between border-b border-rule bg-black px-3.5 py-2 font-mono text-micro uppercase tracking-[0.1em] text-silver">
                <span>FIG 00 / ORBITAL BUS</span>
                <span>{vehicle}</span>
              </div>

              <div className="relative flex-1 bg-black">
                <Suspense fallback={<SatelliteSvgFallback label="LOADING 3D BUS..." />}>
                  <SatelliteCanvas />
                </Suspense>
              </div>

              <div className="pointer-events-none relative z-10 flex items-center justify-between border-t border-rule bg-black px-3.5 py-2 font-mono text-micro uppercase tracking-[0.1em] text-silver tabular">
                <span>ALT 542 KM</span>
                <span>INC 97.4 DEG</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="relative z-10 grid grid-cols-1 gap-6 border-t border-line px-4 py-6 md:px-6 lg:grid-cols-12 lg:items-end">
          {/* Bottom-left: short engineer description + 2 CTAs */}
          <div className="lg:col-span-7">
            <p className="max-w-xl font-mono text-xs leading-relaxed text-fg-muted">
              MULTI-CHANNEL ORBITAL TELEMETRY MONITOR AND ANOMALY ISOLATION
              INTERFACE. INGESTS SIX SUBSYSTEM STREAMS WITH ZERO-COLOR DIAGNOSTICS.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                variant="solid"
                size="lg"
                iconRight={ArrowDownRight}
                onClick={() => scrollToId('overview')}
              >
                Open Dashboard
              </Button>
              <Button
                variant="outline"
                size="lg"
                iconRight={ArrowUpRight}
                onClick={() => scrollToId('alerts')}
              >
                View Alerts
              </Button>
            </div>
          </div>

          {/* Bottom-right: compact mono readouts block */}
          <div className="lg:col-span-5">
            <dl className="grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4 lg:grid-cols-2">
              <div className="bg-surface px-3.5 py-2.5">
                <dt className="font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle">
                  VEHICLE
                </dt>
                <dd className="mt-1 font-mono text-label font-medium uppercase text-fg tabular">
                  {vehicle}
                </dd>
              </div>
              <div className="bg-surface px-3.5 py-2.5">
                <dt className="font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle">
                  ORBIT NO.
                </dt>
                <dd className="mt-1 font-mono text-label font-medium uppercase text-fg tabular">
                  {orbit.toLocaleString('en-US')}
                </dd>
              </div>
              <div className="bg-surface px-3.5 py-2.5">
                <dt className="font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle">
                  LINK
                </dt>
                <dd className="mt-1 font-mono text-label font-medium uppercase text-fg tabular">
                  {link}
                </dd>
              </div>
              <div className="bg-surface px-3.5 py-2.5">
                <dt className="font-mono text-micro uppercase tracking-[0.1em] text-fg-subtle">
                  UTC
                </dt>
                <dd className="mt-1 font-mono text-label font-medium uppercase text-fg tabular">
                  {utc}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Full-width marquee ticker strip directly beneath the hero */}
      <Ticker items={tickerItems} />
    </section>
  );
}
