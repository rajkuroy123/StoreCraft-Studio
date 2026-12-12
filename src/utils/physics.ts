/**
 * Progressive resistance at boundaries (Apple Designing Fluid Interfaces).
 */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55
): number {
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

/**
 * Clamp with soft rubber-band feel during active pointer drag.
 */
export function clampWithRubberband(
  value: number,
  min: number,
  max: number,
  dimension = 40
): number {
  if (value < min) {
    return min - rubberband(min - value, dimension);
  }
  if (value > max) {
    return max + rubberband(value - max, dimension);
  }
  return value;
}

/**
 * Critically damped or slightly under-damped spring animator on display clock.
 * Supports velocity handoff and instant cancellation on new pointer input.
 */
export function animateSpring(opts: {
  from: number;
  to: number;
  initialVelocity?: number;
  dampingRatio?: number;
  response?: number;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}): () => void {
  const {
    from,
    to,
    initialVelocity = 0,
    dampingRatio = 1.0,
    response = 0.32,
    onUpdate,
    onComplete,
  } = opts;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onUpdate(to);
    onComplete?.();
    return () => {};
  }

  const stiffness = Math.pow((2 * Math.PI) / response, 2);
  const damping = (4 * Math.PI * dampingRatio) / response;

  let pos = from;
  let vel = initialVelocity;
  let lastTime = performance.now();
  let rafId = 0;
  let cancelled = false;

  const step = (now: number) => {
    if (cancelled) return;
    const dt = Math.min(0.032, (now - lastTime) / 1000);
    lastTime = now;

    const displacement = pos - to;
    const accel = -stiffness * displacement - damping * vel;
    vel += accel * dt;
    pos += vel * dt;

    onUpdate(pos);

    if (Math.abs(pos - to) < 0.05 && Math.abs(vel) < 0.25) {
      onUpdate(to);
      onComplete?.();
      return;
    }

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);

  return () => {
    cancelled = true;
    cancelAnimationFrame(rafId);
  };
}
