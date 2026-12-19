/**
 * Scroll Director — Master GSAP ScrollTrigger Timeline
 * Glides camera from Hero neural field -> S-SPARC 3D cluster -> calm distant field.
 */

export function createScrollDirector(camera, neuralField, sparcViz) {
  const state = {
    sparcProgress: 0,
    heroOpacity: 1,
    lookTargetX: 0,
    lookTargetY: 0,
    lookTargetZ: 0,
  };

  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return state;
  }

  window.gsap.registerPlugin(window.ScrollTrigger);

  const tl = window.gsap.timeline({
    scrollTrigger: {
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.75,
    },
  });

  // Phase A: Hero (0%) -> S-SPARC Section (~22% - 45%)
  tl.to(camera.position, { x: 22.0, y: 0.2, z: 7.5, duration: 0.25, ease: 'power1.inOut' }, 0.08)
    .to(state, { lookTargetX: 22.2, lookTargetY: 0, lookTargetZ: -2, heroOpacity: 0.22, duration: 0.25, ease: 'power1.inOut' }, 0.08)
    .to(state, { sparcProgress: 1, duration: 0.22, ease: 'none' }, 0.22)
    // Phase B: S-SPARC -> Calm distant field for Publications, Peer Review, Projects, Timeline, Contact
    .to(camera.position, { x: 0, y: 1.5, z: 21, duration: 0.25, ease: 'power1.inOut' }, 0.46)
    .to(state, { lookTargetX: 0, lookTargetY: 0, lookTargetZ: 0, heroOpacity: 0.45, duration: 0.25, ease: 'power1.inOut' }, 0.46);

  return state;
}
