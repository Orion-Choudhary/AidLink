import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';

const TILT_EASING = 0.14;
const GLOW_EASING = 0.22;

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduce(e.matches);
    setReduce(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduce;
}

/**
 * 21st.dev 3D Animated Tilt & Dynamic Glow Card (id: 44838, adapted for AidLink).
 * Uses requestAnimationFrame + CSS custom properties for 60fps pointer tracking
 * without triggering React re-renders on mouse move.
 */
export const TiltGlowCard = forwardRef(function TiltGlowCard(
  {
    children,
    className = '',
    maxTilt = 6,
    perspective = 1100,
    scale = 1.018,
    glowSize = 360,
    glowColor = '#10b981',
    accentColor = '#0e632d',
    disableTilt = false,
    disableGlow = false,
    onClick,
    style,
    ...rest
  },
  forwardedRef
) {
  const [active, setActive] = useState(false);
  const wrapperRef = useRef(null);
  const cardRef = useRef(null);
  const reduceMotion = usePrefersReducedMotion();
  const reduceRef = useRef(reduceMotion);

  const motionRef = useRef({
    rx: 0,
    ry: 0,
    scale: 1,
    mx: 0,
    my: 0,
    targetRx: 0,
    targetRy: 0,
    targetScale: 1,
    targetMx: 0,
    targetMy: 0,
    hover: false,
    frame: 0,
  });

  useEffect(() => {
    reduceRef.current = reduceMotion;
  }, [reduceMotion]);

  const setCardRef = useCallback(
    (node) => {
      cardRef.current = node;
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef]
  );

  const tick = useCallback(() => {
    const card = cardRef.current;
    const m = motionRef.current;
    if (!card) {
      m.frame = 0;
      return;
    }

    const snap = reduceRef.current;
    const tiltK = snap ? 1 : TILT_EASING;
    const glowK = snap ? 1 : GLOW_EASING;

    m.rx += (m.targetRx - m.rx) * tiltK;
    m.ry += (m.targetRy - m.ry) * tiltK;
    m.scale += (m.targetScale - m.scale) * tiltK;
    m.mx += (m.targetMx - m.mx) * glowK;
    m.my += (m.targetMy - m.my) * glowK;

    card.style.setProperty('--rx', m.rx.toFixed(3));
    card.style.setProperty('--ry', m.ry.toFixed(3));
    card.style.setProperty('--s', m.scale.toFixed(4));
    card.style.setProperty('--mx', m.mx.toFixed(2));
    card.style.setProperty('--my', m.my.toFixed(2));

    const settled =
      Math.abs(m.targetRx - m.rx) < 0.01 &&
      Math.abs(m.targetRy - m.ry) < 0.01 &&
      Math.abs(m.targetScale - m.scale) < 0.0005 &&
      Math.abs(m.targetMx - m.mx) < 0.1 &&
      Math.abs(m.targetMy - m.my) < 0.1;

    m.frame = settled && !m.hover ? 0 : requestAnimationFrame(tick);
  }, []);

  const start = useCallback(() => {
    if (!motionRef.current.frame) {
      motionRef.current.frame = requestAnimationFrame(tick);
    }
  }, [tick]);

  useEffect(() => {
    const m = motionRef.current;
    return () => cancelAnimationFrame(m.frame);
  }, []);

  const aim = (e) => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const m = motionRef.current;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    m.targetMx = x;
    m.targetMy = y;

    if (!disableTilt && !reduceRef.current && e.pointerType !== 'touch') {
      m.targetRy = (x / rect.width - 0.5) * 2 * maxTilt;
      m.targetRx = -(y / rect.height - 0.5) * 2 * maxTilt;
      m.targetScale = scale;
    }
    start();
  };

  const handlePointerEnter = (e) => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    const m = motionRef.current;
    m.hover = true;
    if (rect) {
      m.mx = m.targetMx = e.clientX - rect.left;
      m.my = m.targetMy = e.clientY - rect.top;
    }
    setActive(true);
    aim(e);
  };

  const handlePointerLeave = () => {
    const m = motionRef.current;
    m.hover = false;
    m.targetRx = 0;
    m.targetRy = 0;
    m.targetScale = 1;
    setActive(false);
    start();
  };

  const followCursor =
    'translate3d(calc(var(--mx, 0) * 1px - 50%), calc(var(--my, 0) * 1px - 50%), 0)';

  const cardStyle = {
    transform: `perspective(${perspective}px) rotateX(calc(var(--rx, 0) * 1deg)) rotateY(calc(var(--ry, 0) * 1deg)) scale3d(var(--s, 1), var(--s, 1), 1)`,
    boxShadow:
      'calc(var(--ry, 0) * -2px) calc(var(--rx, 0) * 2px + 18px) 38px -14px rgba(2, 6, 23, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.7)',
    transformStyle: 'preserve-3d',
    willChange: 'transform',
    ...style,
  };

  return (
    <div
      ref={wrapperRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={aim}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      className="relative h-full"
    >
      <article
        ref={setCardRef}
        style={cardStyle}
        className={`relative h-full overflow-hidden rounded-2xl border border-emerald-500/20 bg-white/95 backdrop-blur-md transition-[border-color] duration-300 ${
          active ? 'border-emerald-400/60' : ''
        } ${className}`}
        {...rest}
      >
        {/* Pointer-following radial surface spotlight */}
        {!disableGlow && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-0 rounded-full transition-opacity duration-300"
            style={{
              width: `${glowSize}px`,
              height: `${glowSize}px`,
              opacity: active ? 0.16 : 0,
              transform: followCursor,
              background: `radial-gradient(circle, ${glowColor} 0%, ${accentColor} 40%, transparent 72%)`,
              willChange: 'transform, opacity',
            }}
          />
        )}

        {/* Crisp top highlight edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent"
        />

        <div className="relative z-10 h-full">{children}</div>
      </article>
    </div>
  );
});

export default TiltGlowCard;
