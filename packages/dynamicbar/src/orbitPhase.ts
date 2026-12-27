/**
 * Pin the orbit animation to the document timeline so every orbit border
 * (capsule and panel shell) shows the same angle — the panel can then land
 * on the capsule without the highlight jumping.
 */
export function syncDynamicBarOrbitPhase(element: Element | null): void {
  if (!element || typeof element.getAnimations !== 'function') return;
  for (const animation of element.getAnimations()) {
    if ('animationName' in animation && animation.animationName === 'dynamicbar-orbit') {
      animation.startTime = 0;
    }
  }
}
