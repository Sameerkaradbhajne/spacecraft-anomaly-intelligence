import { useEffect, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

/**
 * Monochrome telemetry stat readout with optional number count-up.
 */
export function Stat({
  label,
  value,
  unit,
  detail,
  decimals = 0,
  animate = true,
  inverted = false,
  className = '',
}) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const isNumeric = typeof value === 'number' && Number.isFinite(value);
  const [display, setDisplay] = useState(() => (isNumeric && animate ? 0 : value));

  useEffect(() => {
    if (!isNumeric || !animate) {
      setDisplay(value);
      return undefined;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(value);
      return undefined;
    }

    if (!inView) return undefined;

    const duration = 650;
    const start = performance.now();
    let frameId = 0;

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    }

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, isNumeric, animate, inView]);

  const formatted = isNumeric
    ? Number(display).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : value;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.4 }}
      className={`border border-line p-5 ${
        inverted ? 'bg-inv-bg text-inv-fg' : 'bg-surface text-fg'
      } ${className}`}
    >
      <div
        className={`mb-4 flex items-center justify-between font-mono text-label uppercase tracking-[0.08em] ${
          inverted ? 'text-inv-fg opacity-70' : 'text-fg-muted'
        }`}
      >
        <span>{label}</span>
        {unit ? <span>[{unit}]</span> : null}
      </div>

      <div className="font-mono text-stat font-normal leading-none tracking-[-0.03em] tabular">
        {formatted}
      </div>

      {detail ? (
        <p
          className={`mt-3 border-t pt-2.5 font-mono text-micro uppercase tracking-[0.1em] ${
            inverted
              ? 'border-line-strong text-inv-fg opacity-80'
              : 'border-line text-fg-subtle'
          }`}
        >
          {detail}
        </p>
      ) : null}
    </motion.div>
  );
}
