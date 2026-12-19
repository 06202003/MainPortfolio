/**
 * Scroll Director — Responsive 3D Camera Flight Across Entire Page
 * - Continuous, smooth 3D camera journey across all sections (0% -> 100%)
 * - Single clean S-SPARC pin (+65% desktop) with anticipatePin: 1
 * - Zero scroll lockups, zero blur over 3D
 */

const SPARC_PHASES = [
  'Phase P1–P2: Initial student prompts route heavily to LLM inference.',
  'Phase P3–P5: Semantic cache accumulates; green retrieval paths overtake LLM calls.',
  'Phase P6–P7: Peak reuse — 83.94% of 2,122,873 tokens served without external LLM calls.',
];

export function createScrollDirector(camera) {
  const state = {
    sparcProgress: 0,
    heroOpacity: 1,
    lookTargetX: 0,
    lookTargetY: 0,
    lookTargetZ: 0,
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  if (prefersReducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return state;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  const phaseTextEl = document.getElementById('sparc-phase-text');
  const mm = gsap.matchMedia();

  // Desktop (>= 992px): Full 3D Scroll Flight
  mm.add('(min-width: 992px)', () => {
    // 1. Hero -> Fly INTO Neural Universe
    const heroSec = document.getElementById('home');
    const heroCue = document.getElementById('heroScrollCue');
    if (heroSec) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSec,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.5,
        },
      });
      heroTl.to(camera.position, { z: 8.0, y: 0.8, ease: 'none' }, 0);
      if (heroCue) heroTl.to(heroCue, { opacity: 0, ease: 'none' }, 0);
    }

    // 2. S-SPARC Stage (Pin +65% with anticipatePin: 1)
    const sparcSec = document.getElementById('sparc');
    if (sparcSec) {
      const sparcTl = gsap.timeline({
        scrollTrigger: {
          trigger: sparcSec,
          start: 'top top+=68',
          end: '+=65%',
          pin: true,
          anticipatePin: 1,
          scrub: 0.5,
          onUpdate: (self) => {
            if (phaseTextEl) {
              const p = self.progress;
              phaseTextEl.textContent = p < 0.33 ? SPARC_PHASES[0] : p < 0.72 ? SPARC_PHASES[1] : SPARC_PHASES[2];
            }
          },
        },
      });
      sparcTl
        .to(camera.position, { x: 22.8, y: 0.1, z: 5.5, duration: 0.25, ease: 'power1.inOut' }, 0)
        .to(state, { lookTargetX: 23.2, lookTargetY: 0.1, lookTargetZ: -2, heroOpacity: 0.2, duration: 0.25, ease: 'power1.inOut' }, 0)
        .to(state, { sparcProgress: 1, duration: 0.75, ease: 'none' }, 0.2);
    }

    // 3. Publications -> Projects -> Contact: Continuous 3D Camera Sweep
    const pubSec = document.getElementById('publications');
    if (pubSec) {
      gsap.to(camera.position, {
        x: -3.5,
        y: 2.2,
        z: 14,
        scrollTrigger: {
          trigger: pubSec,
          start: 'top 90%',
          end: 'bottom top',
          scrub: 0.7,
        },
      });
      gsap.to(state, {
        lookTargetX: 0,
        lookTargetY: 0,
        lookTargetZ: 0,
        heroOpacity: 0.6,
        scrollTrigger: {
          trigger: pubSec,
          start: 'top 90%',
          end: 'top 35%',
          scrub: 0.6,
        },
      });
    }

    const reachSec = document.getElementById('reach');
    if (reachSec) {
      gsap.to(camera.position, {
        x: 2.5,
        y: -1.0,
        z: 18,
        scrollTrigger: {
          trigger: '#portfolio',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: 0.7,
        },
      });
    }
  });

  // Project Thumbnail Parallax & Timeline Draw
  document.querySelectorAll('.ns-proj-thumb img').forEach((img) => {
    gsap.fromTo(
      img,
      { y: -16 },
      {
        y: 16,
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

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  return state;
}
