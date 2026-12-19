/**
 * Scroll Director — Lenis + Master GSAP ScrollTrigger Timeline
 * Handles:
 * - Smooth Lenis scrolling (desktop/motion-enabled)
 * - Top scroll progress bar & right-side section dots
 * - Pinned Hero (150vh), Pinned S-SPARC (340vh scrub), Desktop Horizontal Publications track
 * - Project thumbnail parallax & Timeline vertical line draw
 */

const SPARC_PHASES = [
  'Phase P1–P2: Initial student prompts route heavily to LLM inference.',
  'Phase P3–P5: Semantic cache accumulates; green retrieval paths overtake LLM calls.',
  'Phase P6–P7: Peak reuse — 83.94% of 2,122,873 tokens served without external LLM calls.',
];

export function createScrollDirector(camera, neuralField, sparcViz) {
  const state = {
    sparcProgress: 0,
    heroOpacity: 1,
    lookTargetX: 0,
    lookTargetY: 0,
    lookTargetZ: 0,
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll progress bar & section dots (works even without GSAP)
  const progressBar = document.getElementById('scrollProgressBar');
  const dotLinks = Array.from(document.querySelectorAll('.ns-dot-link'));
  const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
  const trackedSections = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'reach']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function syncNavAndProgress() {
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    if (progressBar) progressBar.style.width = `${pct}%`;

    let currentId = 'home';
    const triggerY = window.scrollY + window.innerHeight * 0.35;
    for (const sec of trackedSections) {
      if (sec.offsetTop <= triggerY) currentId = sec.id;
    }

    dotLinks.forEach((d) => d.classList.toggle('active', d.getAttribute('href') === `#${currentId}`));
    navLinks.forEach((n) => n.classList.toggle('active', n.getAttribute('href') === `#${currentId}`));
  }

  window.addEventListener('scroll', syncNavAndProgress, { passive: true });
  syncNavAndProgress();

  if (prefersReducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return state;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  // Lenis Smooth Scroll
  let lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (target && lenis) {
          e.preventDefault();
          lenis.scrollTo(target, { offset: -72 });
        }
      });
    });
  }

  const phaseTextEl = document.getElementById('sparc-phase-text');
  const mm = gsap.matchMedia();

  // Desktop (>= 992px): Pinned Hero, Pinned S-SPARC, Horizontal Publications
  mm.add('(min-width: 992px)', () => {
    // 1. HERO PIN (~150vh) -> Camera flies forward INTO neural field
    const heroSec = document.getElementById('home');
    const heroTitle = document.getElementById('heroTitle');
    const heroCue = document.getElementById('heroScrollCue');
    if (heroSec) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSec,
          start: 'top top',
          end: '+=55%',
          pin: true,
          scrub: 0.7,
        },
      });
      heroTl.to(camera.position, { z: 8.5, y: 0.5, ease: 'none' }, 0);
      if (heroTitle) heroTl.to(heroTitle, { scale: 1.06, opacity: 0.25, ease: 'none' }, 0);
      if (heroCue) heroTl.to(heroCue, { opacity: 0, ease: 'none' }, 0);
    }

    // 2. S-SPARC PINNED STAGE (~300vh scrub)
    const sparcSec = document.getElementById('sparc');
    if (sparcSec) {
      const sparcTl = gsap.timeline({
        scrollTrigger: {
          trigger: sparcSec,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: 0.8,
          onUpdate: (self) => {
            if (phaseTextEl) {
              const p = self.progress;
              phaseTextEl.textContent = p < 0.33 ? SPARC_PHASES[0] : p < 0.72 ? SPARC_PHASES[1] : SPARC_PHASES[2];
            }
          },
        },
      });
      sparcTl
        .to(camera.position, { x: 22.0, y: 0.2, z: 7.5, duration: 0.2, ease: 'power1.inOut' }, 0)
        .to(state, { lookTargetX: 22.2, lookTargetY: 0, lookTargetZ: -2, heroOpacity: 0.22, duration: 0.2, ease: 'power1.inOut' }, 0)
        .to(state, { sparcProgress: 1, duration: 0.8, ease: 'none' }, 0.15);
    }

    // 3. PUBLICATIONS HORIZONTAL TRACK
    const pubWrap = document.getElementById('pubHorizontalWrap');
    const pubTrack = document.getElementById('pubTrack');
    if (pubWrap && pubTrack) {
      const getScrollDist = () => Math.max(0, pubTrack.scrollWidth - pubWrap.clientWidth);
      gsap.to(pubTrack, {
        x: () => -getScrollDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: '#publications',
          start: 'top top+=72',
          end: () => `+=${getScrollDist() + 200}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
    }

    // Return camera to calm distant field after S-SPARC
    const portfolioSec = document.getElementById('portfolio');
    if (portfolioSec) {
      gsap.to(camera.position, {
        x: 0,
        y: 1.5,
        z: 20,
        scrollTrigger: {
          trigger: portfolioSec,
          start: 'top bottom',
          end: 'top center',
          scrub: 0.8,
        },
      });
      gsap.to(state, {
        lookTargetX: 0,
        lookTargetY: 0,
        lookTargetZ: 0,
        heroOpacity: 0.45,
        scrollTrigger: {
          trigger: portfolioSec,
          start: 'top bottom',
          end: 'top center',
          scrub: 0.8,
        },
      });
    }
  });

  // 4. PROJECT THUMBNAIL PARALLAX (±35px) & TIMELINE DRAW (All Viewports)
  document.querySelectorAll('.ns-proj-thumb img').forEach((img) => {
    gsap.fromTo(
      img,
      { y: -24 },
      {
        y: 24,
        ease: 'none',
        scrollTrigger: {
          trigger: img.closest('.ns-card-small'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  const timelineLine = document.getElementById('timelineProgress');
  if (timelineLine) {
    gsap.to(timelineLine, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.ns-timeline',
        start: 'top 75%',
        end: 'bottom 65%',
        scrub: 0.5,
      },
    });
  }

  return state;
}
