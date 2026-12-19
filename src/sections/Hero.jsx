import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Button, Ticker } from '../components';
import { Magnetic } from '../components/Magnetic';
import { SatelliteSvgFallback } from '../components/SatelliteSvgFallback';
import { useUtcClock } from '../hooks/useUtcClock';
import { useLenisScroll } from '../hooks/LenisContext';
import { IMAGES_ENABLED, USE_SATELLITE_V2 } from '../config';

const SatelliteCanvas = lazy(() =>
  USE_SATELLITE_V2
    ? import('../components/SatelliteCanvasV2')
    : import('../components/SatelliteCanvas')
);

const HEADLINE_LINES = [
  { text: 'SIGNAL', italic: false },
  { text: 'IN THE', italic: true },
  { text: 'NOISE.', italic: false },
];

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
  theme = 'dark',
  loading = false,
  error = null,
}) {
  const utc = useUtcClock();
  const { scrollToSection } = useLenisScroll();
  const heroBoxRef = useRef(null);
  const glowRef = useRef(null);
  const [pointerEnabled, setPointerEnabled] = useState(false);

  const headShiftRaw = useMotionValue(0);
  const headShiftX = useSpring(headShiftRaw, { stiffness: 120, damping: 24, mass: 0.4 });

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPointerEnabled(fine && !reduced);
  }, []);

  const handleHeroPointerMove = (e) => {
    if (!pointerEnabled || !heroBoxRef.current) return;
    const rect = heroBoxRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5..0.5
    headShiftRaw.set(nx * 12); // max +/-6px

    if (glowRef.current) {
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      const mask = `radial-gradient(300px circle at ${lx}px ${ly}px, #000000 0%, transparent 72%)`;
      glowRef.current.style.maskImage = mask;
      glowRef.current.style.webkitMaskImage = mask;
      glowRef.current.style.opacity = '1';
    }
  };

  const handleHeroPointerLeave = () => {
    headShiftRaw.set(0);
    if (glowRef.current) glowRef.current.style.opacity = '0';
  };

  const vehicle = manifest?.vehicle ?? '---';
  const orbit = manifest?.orbit ?? 0;
  const link = manifest?.link ?? '---';
  const altKm = manifest?.alt_km;
  const incDeg = manifest?.inc_deg;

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
      <div
        ref={heroBoxRef}
        onMouseMove={handleHeroPointerMove}
        onMouseLeave={handleHeroPointerLeave}
        className="relative mx-auto flex min-h-[calc(100vh-56px)] w-full max-w-shell flex-col overflow-hidden border-x border-line"
      >
        {/* Subtle low-opacity Earth horizon/limb image behind the 12-column grid */}
        {IMAGES_ENABLED ? (
          <img
            src="/images/hero-earth-limb.webp"
            alt=""
            aria-hidden="true"
            width={1600}
            height={900}
            loading="eager"
            decoding="async"
            className={`hero-bg-mask pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom ${
              theme === 'light' ? 'opacity-[0.08] invert' : 'opacity-[0.14]'
            }`}
            style={{ filter: 'grayscale(1) contrast(1.15) brightness(0.8)' }}
          />
        ) : null}

        {/* Visible 12-column vertical hairline grid */}
        <div
          aria-hidden="true"
          className="hairline-grid-bg pointer-events-none absolute inset-0 opacity-60"
        />

        {/* Soft radial brightening following cursor over grid lines (white 8%, 300px) */}
        {pointerEnabled ? (
          <div
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
            style={{
              backgroundImage:
                theme === 'light'
                  ? 'linear-gradient(to right, rgba(0,0,0,0.08) 1px, transparent 1px)'
                  : 'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: 'calc(100% / 12) 100%',
              backgroundPosition: 'left top',
            }}
          />
        ) : null}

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
        <div className="relative z-10 grid flex-1 grid-cols-1 gap-6 px-4 py-8 md:px-6 lg:grid-cols-12 lg:items-center lg:gap-4 lg:py-6">
          {/* Headline spanning majority of width */}
          <motion.div
            style={pointerEnabled ? { x: headShiftX } : undefined}
            className="lg:col-span-7"
          >
            <h1 className="font-display text-[clamp(64px,11.2vw,164px)] font-normal leading-[0.86] tracking-[-0.04em] text-fg">
              {HEADLINE_LINES.map((line, index) => (
                <span key={line.text} className="block overflow-hidden">
                  <motion.span
                    className={`block ${line.italic ? 'italic' : ''}`}
                    initial={{ y: '108%' }}
                    animate={{ y: '0%' }}
                    transition={{
                      duration: 0.7,
                      delay: 0.08 * index,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {line.text}
                  </motion.span>
                </span>
              ))}
            </h1>
          </motion.div>

          {/* Right-side 3D satellite viewport (crosshairs outside overflow-hidden) */}
          <div className="lg:col-span-5">
            <div className="relative">
              <span aria-hidden="true" className="crosshair-mark -left-[5px] -top-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -right-[5px] -top-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -left-[5px]" />
              <span aria-hidden="true" className="crosshair-mark -bottom-[5px] -right-[5px]" />

              <div
                id="hero-3d-slot"
                aria-label="Interactive 3D spacecraft model"
                className={`relative flex aspect-square w-full flex-col justify-between overflow-hidden border border-line lg:aspect-[5/4] ${
                  USE_SATELLITE_V2 && theme === 'light' ? 'bg-paper' : 'bg-black'
                }`}
              >
                <div
                  className={`pointer-events-none relative z-10 flex items-center justify-between border-b px-3.5 py-2 font-mono text-micro uppercase tracking-[0.1em] ${
                    USE_SATELLITE_V2 && theme === 'light'
                      ? 'border-mist bg-paper text-ash'
                      : 'border-rule bg-black text-silver'
                  }`}
                >
                  <span>FIG 00 / ORBITAL BUS</span>
                  <span>{vehicle}</span>
                </div>

                <div className={`relative flex-1 ${USE_SATELLITE_V2 && theme === 'light' ? 'bg-paper' : 'bg-black'}`}>
                  <Suspense fallback={<SatelliteSvgFallback label="LOADING 3D BUS..." />}>
                    <SatelliteCanvas theme={theme} />
                  </Suspense>
                </div>

                <div
                  className={`pointer-events-none relative z-10 flex items-center justify-between border-t px-3.5 py-2 font-mono text-micro uppercase tracking-[0.1em] tabular ${
                    USE_SATELLITE_V2 && theme === 'light'
                      ? 'border-mist bg-paper text-ash'
                      : 'border-rule bg-black text-silver'
                  }`}
                >
                  <span>ALT {altKm != null ? `${altKm} KM` : '---'}</span>
                  <span>INC {incDeg != null ? `${incDeg} DEG` : '---'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Metadata Row */}
        <div className="relative z-10 grid grid-cols-1 gap-6 border-t border-line px-4 py-6 md:px-6 lg:grid-cols-12 lg:items-end">
          {/* Bottom-left: short engineer description + 2 CTAs */}
          <div className="lg:col-span-7">
            <p className="max-w-xl font-sans text-sm leading-relaxed text-fg-muted">
              MULTI-CHANNEL ORBITAL TELEMETRY MONITOR AND ANOMALY ISOLATION
              INTERFACE. INGESTS SIX SUBSYSTEM STREAMS WITH ZERO-COLOR DIAGNOSTICS.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Magnetic>
                <Button
                  variant="solid"
                  size="lg"
                  iconRight={ArrowDownRight}
                  onClick={() => scrollToSection('overview')}
                >
                  Open Dashboard
                </Button>
              </Magnetic>
              <Magnetic>
                <Button
                  variant="outline"
                  size="lg"
                  iconRight={ArrowUpRight}
                  onClick={() => scrollToSection('alerts')}
                >
                  View Alerts
                </Button>
              </Magnetic>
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
