import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

/**
 * Minimal monochrome dot cursor inverting via mix-blend-mode: difference.
 * Active only on fine-pointer desktop devices.
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const springX = useSpring(rawX, { stiffness: 700, damping: 45, mass: 0.4 });
  const springY = useSpring(rawY, { stiffness: 700, damping: 45, mass: 0.4 });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    const handleMove = (event) => {
      setVisible(true);
      if (prefersReduced) {
        springX.jump(event.clientX);
        springY.jump(event.clientY);
      } else {
        rawX.set(event.clientX);
        rawY.set(event.clientY);
      }

      const interactive = event.target?.closest?.('a, button, input, select, textarea, [role="button"]');
      setActive(Boolean(interactive));
    };

    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    return () => {
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
    };
  }, [rawX, rawY, springX, springY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[100] bg-white"
      style={{
        x: springX,
        y: springY,
        translateX: '-50%',
        translateY: '-50%',
        mixBlendMode: 'difference',
        opacity: visible ? 1 : 0,
      }}
      animate={{
        width: active ? 22 : 10,
        height: active ? 22 : 10,
      }}
      transition={{ duration: 0.14, ease: 'easeOut' }}
    />
  );
}
