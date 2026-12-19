import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import {
  CURSOR_STYLE,
  CURSOR_VIEW_STATE,
  ROBOT_COLOUR,
  ROBOT_CURSOR_SIZE,
  ROBOT_REALISTIC,
} from '../config';

const RobotCursor = lazy(() => import('./RobotCursor'));

/**
 * Monochrome / Bolt 3D custom cursor (light motion: follow, blink, click hop).
 * - Single pointermove source of truth + 1-second presence watchdog.
 * - All cursor DOM nodes carry .cursor-layer (pointer-events: none !important).
 */
export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState('default'); // default | open | rotate | view | chart | native
  const [theme, setTheme] = useState('dark');
  const [robotFallback, setRobotFallback] = useState(false);
  const [isMovingRecently, setIsMovingRecently] = useState(true);
  const [remountSignal, setRemountSignal] = useState(0);

  const debugMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debug') === 'cursor';

  const modeRef = useRef('default');
  const visibleRef = useRef(false);
  const velocityRef = useRef({ x: 0, y: 0 });
  const lastPosRef = useRef({ x: -100, y: -100 });
  const lastMoveMsRef = useRef(performance.now());
  const clickAtMsRef = useRef(-10000);
  const invalidateTickRef = useRef(null);
  const robotWrapRef = useRef(null);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const dotX = useSpring(rawX, { stiffness: 900, damping: 50, mass: 0.25 });
  const dotY = useSpring(rawY, { stiffness: 900, damping: 50, mass: 0.25 });

  const ringX = useSpring(rawX, { stiffness: 180, damping: 22, mass: 0.55 });
  const ringY = useSpring(rawY, { stiffness: 180, damping: 22, mass: 0.55 });

  const robotX = useSpring(rawX, { stiffness: 190, damping: 18, mass: 0.65 });
  const robotY = useSpring(rawY, { stiffness: 190, damping: 18, mass: 0.65 });

  useEffect(() => {
    const readTheme = () => {
      setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    };
    readTheme();
    const obs = new MutationObserver(readTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || prefersReduced) {
      if (debugMode) console.info('[CursorDebug] Disabled (touch or prefers-reduced-motion).');
      return undefined;
    }

    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    const updateMode = (next) => {
      if (modeRef.current !== next && debugMode) {
        console.info(`[CursorDebug] mode=${next}`);
      }
      modeRef.current = next;
      setMode(next);
    };

    let idleWindowTimer = 0;

    const handlePointerMove = (event) => {
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;

      const prevX = Number.isFinite(lastPosRef.current.x) ? lastPosRef.current.x : event.clientX;
      const prevY = Number.isFinite(lastPosRef.current.y) ? lastPosRef.current.y : event.clientY;
      const dx = event.clientX - prevX;
      const dy = event.clientY - prevY;
      lastPosRef.current = { x: event.clientX, y: event.clientY };
      velocityRef.current = {
        x: Number.isFinite(dx) ? dx : 0,
        y: Number.isFinite(dy) ? dy : 0,
      };
      lastMoveMsRef.current = performance.now();

      rawX.set(event.clientX);
      rawY.set(event.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
      setIsMovingRecently(true);
      window.clearTimeout(idleWindowTimer);
      idleWindowTimer = window.setTimeout(() => setIsMovingRecently(false), 3000);

      const target = event.target;
      if (!target || !target.closest) {
        updateMode('default');
        return;
      }

      if (
        target.closest(
          'input, textarea, select, [data-native-cursor], .plotly .draglayer, .plotly .modebar'
        )
      ) {
        updateMode('native');
        return;
      }

      if (target.closest('.js-plotly-plot')) {
        updateMode('chart');
        return;
      }

      if (target.closest('#hero-3d-slot')) {
        updateMode('rotate');
        return;
      }

      if (target.closest('a, button, [role="button"]')) {
        updateMode('open');
        return;
      }

      if (CURSOR_VIEW_STATE && target.closest('[data-cursor="view"]')) {
        updateMode('view');
        return;
      }

      updateMode('default');
    };

    const handleClick = (event) => {
      if (debugMode) {
        const el = event.target;
        const tag = el?.tagName || 'UNKNOWN';
        const cls = typeof el?.className === 'string' ? el.className : '';
        console.info(`[CursorDebug] click target: <${tag}> class="${cls}"`);
        if (el && el.closest && el.closest('.cursor-layer')) {
          console.warn('[CursorDebug] WARNING: click landed inside .cursor-layer!');
        }
      }
      clickAtMsRef.current = performance.now();
    };

    const watchdog = window.setInterval(() => {
      const now = performance.now();
      if (now - lastMoveMsRef.current < 2000 && !document.hidden) {
        if (!visibleRef.current) {
          visibleRef.current = true;
          setVisible(true);
          if (debugMode) console.info('[CursorDebug] Watchdog re-showed hidden cursor.');
        }
        const canvas = robotWrapRef.current?.querySelector('canvas');
        if (canvas && (canvas.width === 0 || canvas.height === 0)) {
          setRemountSignal((s) => s + 1);
          if (debugMode) console.info('[CursorDebug] Watchdog remounted blank robot canvas.');
        } else {
          invalidateTickRef.current?.();
        }
      }
    }, 1000);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });

    return () => {
      window.clearTimeout(idleWindowTimer);
      window.clearInterval(watchdog);
      document.documentElement.classList.remove('has-custom-cursor');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('click', handleClick);
    };
  }, [rawX, rawY, debugMode]);

  if (!enabled) return null;

  const useRobot = CURSOR_STYLE === 'robot' && !robotFallback;
  const hidden = !visible || mode === 'native';
  const showLabel = mode === 'open' || mode === 'rotate' || mode === 'view';
  const labelText = mode === 'rotate' ? 'ROTATE' : mode === 'view' ? 'VIEW' : 'OPEN';
  const outlineSize = showLabel ? 56 : mode === 'chart' ? 24 : 28;

  return (
    <div className="cursor-layer" aria-hidden="true">
      {useRobot ? (
        <>
          <motion.div
            ref={robotWrapRef}
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[99] transition-opacity duration-150"
            style={{
              x: robotX,
              y: robotY,
              translateX: '10px',
              translateY: '10px',
              width: ROBOT_CURSOR_SIZE,
              height: ROBOT_CURSOR_SIZE,
              opacity: hidden || mode === 'chart' ? 0 : 1,
            }}
          >
            <div
              className="pointer-events-none absolute bottom-2 left-1/2 h-3 w-12 -translate-x-1/2 rounded-full bg-black/25 blur-[4px]"
            />

            <Suspense fallback={null}>
              <RobotCursor
                size={ROBOT_CURSOR_SIZE}
                theme={theme}
                useColour={ROBOT_COLOUR}
                realistic={ROBOT_REALISTIC}
                debugMode={debugMode}
                isMovingRecently={isMovingRecently}
                remountSignal={remountSignal}
                invalidateTickRef={invalidateTickRef}
                modeRef={modeRef}
                velocityRef={velocityRef}
                clickAtMsRef={clickAtMsRef}
                onFallback={(reason) => {
                  if (debugMode) console.info(`[CursorDebug] Fallback to square cursor: ${reason}`);
                  setRobotFallback(true);
                }}
              />
            </Suspense>

            {showLabel ? (
              <span
                className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 border border-white/30 bg-black/75 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-white"
                style={{ mixBlendMode: 'difference' }}
              >
                {labelText}
              </span>
            ) : null}
          </motion.div>

          {mode === 'chart' && !hidden ? (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none fixed left-0 top-0 z-[100] flex h-6 w-6 items-center justify-center"
              style={{
                x: ringX,
                y: ringY,
                translateX: '-50%',
                translateY: '-50%',
                mixBlendMode: 'difference',
              }}
            >
              <span className="absolute h-px w-full bg-white" />
              <span className="absolute h-full w-px bg-white" />
            </motion.div>
          ) : null}

          <motion.div
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[101] bg-white"
            style={{
              x: dotX,
              y: dotY,
              translateX: '-50%',
              translateY: '-50%',
              width: 4,
              height: 4,
              mixBlendMode: 'difference',
              opacity: hidden || mode === 'chart' ? 0 : 1,
            }}
          />
        </>
      ) : (
        <>
          <motion.div
            aria-hidden="true"
            className={`pointer-events-none fixed left-0 top-0 z-[100] flex items-center justify-center ${
              mode === 'chart' ? '' : 'border border-white'
            }`}
            style={{
              x: ringX,
              y: ringY,
              translateX: '-50%',
              translateY: '-50%',
              mixBlendMode: 'difference',
              opacity: hidden ? 0 : 1,
            }}
            animate={{
              width: outlineSize,
              height: outlineSize,
            }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            {showLabel ? (
              <span className="font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-white">
                {labelText}
              </span>
            ) : mode === 'chart' ? (
              <>
                <span className="absolute h-px w-full bg-white" />
                <span className="absolute h-full w-px bg-white" />
              </>
            ) : null}
          </motion.div>

          <motion.div
            aria-hidden="true"
            className="pointer-events-none fixed left-0 top-0 z-[101] bg-white"
            style={{
              x: dotX,
              y: dotY,
              translateX: '-50%',
              translateY: '-50%',
              mixBlendMode: 'difference',
              opacity: hidden || showLabel || mode === 'chart' ? 0 : 1,
            }}
            animate={{
              width: 8,
              height: 8,
            }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
          />
        </>
      )}
    </div>
  );
}
