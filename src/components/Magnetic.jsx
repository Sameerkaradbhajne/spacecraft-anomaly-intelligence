import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * Subtle magnetic pull wrapper (max 8px within 80px proximity).
 * Automatically disabled on touch devices and under prefers-reduced-motion.
 */
export function Magnetic({
  children,
  strength = 6,
  radius = 80,
  className = '',
}) {
  const ref = useRef(null);
  const pressedRef = useRef(false);
  const [enabled, setEnabled] = useState(false);

  const clampedStrength = Math.min(strength, 6);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 20, mass: 0.35 });
  const sy = useSpring(y, { stiffness: 260, damping: 20, mass: 0.35 });

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return undefined;

    setEnabled(true);

    const onMove = (e) => {
      const el = ref.current;
      if (!el || pressedRef.current) {
        x.set(0);
        y.set(0);
        return;
      }
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist <= radius && dist > 0) {
        const pull = (1 - dist / radius) * clampedStrength;
        x.set((dx / dist) * pull);
        y.set((dy / dist) * pull);
      } else {
        x.set(0);
        y.set(0);
      }
    };

    const onDown = () => {
      pressedRef.current = true;
      x.set(0);
      y.set(0);
    };

    const onUp = () => {
      pressedRef.current = false;
    };

    const onLeave = () => {
      pressedRef.current = false;
      x.set(0);
      y.set(0);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [radius, clampedStrength, x, y]);

  if (!enabled) {
    return <span className={`inline-flex ${className}`}>{children}</span>;
  }

  return (
    <motion.span
      ref={ref}
      style={{ x: sx, y: sy }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.span>
  );
}
