import type { Transition } from "framer-motion";

/**
 * Weighted, mechanical easing for The Machined Gallery.
 * Deliberate deceleration, zero bounce.
 */
export const MACHINED_EASE = [0.22, 1, 0.36, 1] as const;

export const machinedTransition: Transition = {
  duration: 0.45,
  ease: MACHINED_EASE,
};

export const machinedFastTransition: Transition = {
  duration: 0.24,
  ease: MACHINED_EASE,
};

export const machinedSlowTransition: Transition = {
  duration: 0.72,
  ease: MACHINED_EASE,
};

export const viewportOnce = {
  once: true,
  amount: 0.15,
} as const;
