import { motion } from 'framer-motion';
import { MOTION } from '../styles/tokens';

/**
 * Numbered editorial section with animated top hairline rule.
 */
export function Section({
  id,
  number = '01',
  title,
  kicker,
  meta,
  children,
  className = '',
}) {
  return (
    <section
      id={id}
      className={`relative w-full scroll-mt-nav py-12 md:py-16 lg:py-20 ${className}`}
    >
      {/* Animated thin hairline top rule */}
      <div className="relative mb-6 h-px w-full overflow-hidden bg-line">
        <motion.div
          className="h-full w-full origin-left bg-fg"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: MOTION.lineDuration, ease: MOTION.easeOut }}
        />
        <span
          aria-hidden="true"
          className="crosshair-mark -left-[4px] -top-[4px]"
        />
        <span
          aria-hidden="true"
          className="crosshair-mark -right-[4px] -top-[4px]"
        />
      </div>

      {/* Section Header */}
      <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-2">
          <p className="font-mono text-label uppercase tracking-[0.08em] text-fg-muted tabular">
            {number}
            {kicker ? ` / ${kicker}` : ''}
          </p>
        </div>

        <div className="overflow-hidden md:col-span-7">
          <motion.h2
            className="font-display text-display-sm font-normal tracking-[-0.03em] text-fg"
            initial={{ y: '100%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: MOTION.revealDuration, ease: MOTION.easeOut }}
          >
            {title}
          </motion.h2>
        </div>

        {meta ? (
          <div className="md:col-span-3 md:text-right">
            <div className="font-mono text-label uppercase tracking-[0.08em] text-fg-subtle">
              {meta}
            </div>
          </div>
        ) : null}
      </div>

      {children}
    </section>
  );
}
