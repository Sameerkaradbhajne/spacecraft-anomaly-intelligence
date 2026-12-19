import { useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/**
 * Full-width editorial interlude band (~50vh) between Overview and Telemetry.
 * Subtle monochrome solar array image with max 40px scroll parallax and
 * large Instrument Serif statement.
 */
export function InterludeBand() {
  const ref = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  // Subtle vertical parallax constrained strictly to [-20px, +20px] (40px total)
  const y = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [-20, 20]);

  return (
    <section
      ref={ref}
      aria-label="Orbital telemetry statement"
      className="relative my-8 w-full overflow-hidden border-y border-line bg-black"
    >
      <div className="relative flex min-h-[46vh] w-full flex-col justify-between md:min-h-[50vh]">
        {!loaded ? (
          <div aria-hidden="true" className="hatch-pattern absolute inset-0" />
        ) : null}

        {/* Parallax monochrome solar array photograph */}
        <motion.div
          style={{ y }}
          className="pointer-events-none absolute -inset-y-6 inset-x-0"
        >
          <img
            src="/images/interlude-solar-array.webp"
            alt="Monochrome close-up of spacecraft solar array structure"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`figure-img h-full w-full object-cover transition-opacity duration-500 ${
              loaded ? 'opacity-45' : 'opacity-0'
            }`}
          />
        </motion.div>

        {/* Solid monochrome dark veil for crisp serif legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/45"
        />

        {/* Top hairline label */}
        <div className="relative z-10 mx-auto flex w-full max-w-shell items-center justify-between px-4 py-4 font-mono text-micro uppercase tracking-[0.12em] text-silver md:px-6">
          <span>FIG 01 / SOLAR ARRAY TRUSS</span>
          <span>LEO TELEMETRY ARCHIVE</span>
        </div>

        {/* Center-left editorial serif statement */}
        <div className="relative z-10 mx-auto w-full max-w-shell px-4 py-12 md:px-6">
          <p className="max-w-4xl font-display text-[clamp(36px,5.6vw,84px)] font-normal leading-[0.94] tracking-[-0.03em] text-white">
            Fault detection begins{' '}
            <span className="italic">before the fault.</span>
          </p>
        </div>

        {/* Bottom credit bar */}
        <div className="relative z-10 mx-auto flex w-full max-w-shell items-center justify-between border-t border-rule px-4 py-3 font-mono text-[9px] uppercase tracking-[0.12em] text-ash md:px-6">
          <span>SUBSYSTEM / POWER &amp; ATTITUDE</span>
          <span>SOURCE / PROJECT ARCHIVE (MONOCHROME)</span>
        </div>
      </div>
    </section>
  );
}
